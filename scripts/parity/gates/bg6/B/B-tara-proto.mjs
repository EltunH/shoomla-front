// Gate BG6 round 1, checker B: FC2 tara block on the prototype (owner data, Sahib, Quba Bağı): box off / on, row,
// counts '' / 0 / 2.5 / = balance / balance + 1, «Qayıtmır» texts, focus + Tab, the same type twice over the balance,
// a drawer farm change with a typed line, Escape. Every write stays in the throw-away context. P:5883-5914,
// P:15561-15565, P:15688-15700.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg6/B/B-tara-proto.mjs [width] > <scratch>/B-tara-proto-<width>.txt
import { modal, openFin, show, st } from '../../../fin-a/lib.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const wait = (p, ms = 350) => p.waitForTimeout(ms);
const body = (p) => p.locator('.agri-drawer-body');
const TARA = /Yüklə qayıdan tara getdi/;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    console.log(`${tag} FAILED: ${String(e).split('\n')[0]}`);
  }
};
const taraBox = (p) =>
  p.evaluate(() => {
    const btn = [...document.querySelectorAll('.agri-drawer-body button')].find((b) => /Yüklə qayıdan tara getdi/.test(b.innerText));
    if (!btn) return null;
    const box = btn.parentElement;
    const rows = [...box.querySelectorAll('select')].map((s) => {
      const row = s.parentElement;
      const r = row.getBoundingClientRect();
      return {
        type: s.options[s.selectedIndex]?.text ?? '',
        value: s.value,
        opts: [...s.options].map((o) => o.text),
        qty: row.querySelector('input')?.value,
        bal: [...row.querySelectorAll('span.tnum')].map((x) => x.innerText.trim()).join(''),
        row: `${Math.round(r.width)}x${Math.round(r.height)}`,
      };
    });
    const msgs = [...box.querySelectorAll('div')]
      .filter((d) => d.innerText.trim() && ![...d.children].some((c) => ['DIV', 'SELECT', 'BUTTON'].includes(c.tagName)))
      .map((d) => `${d.innerText.trim().slice(0, 90)}|${getComputedStyle(d).color}|${getComputedStyle(d).fontSize}`);
    const r = box.getBoundingClientRect();
    return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, rows, msgs, scrollWidth: document.documentElement.scrollWidth };
  });
const save = async (p) => {
  const b = p.getByRole('button', { name: /^Gəliri qeyd et$/ });
  return (await b.count()) ? (await st(b, ['backgroundColor', 'cursor'])).backgroundColor : null;
};
const qty = (p, n = 0) => body(p).locator('input[placeholder="say"]').nth(n);
const inp = (p, ph) => body(p).locator(`input[placeholder="${ph}"]`);
const ddPick = (p, t) =>
  p.evaluate((t) => {
    const box = [...document.querySelectorAll('.agri-drawer-body [data-selbox] div')].find((d) => getComputedStyle(d).overflowY === 'auto');
    const c = box && [...box.children].find((x) => x.innerText.trim().startsWith(t));
    if (c) c.click();
    return c ? c.innerText.trim() : null;
  }, t);

try {
  const p = await openFin(browser, width, { tab: 'Gəlir', farm: 'Quba Bağı' });
  await p.getByRole('button', { name: /Yeni gəlir/ }).first().click();
  await wait(p, 700);
  await step('sale', async () => {
    await inp(p, 'sort axtar…').click();
    await inp(p, 'sort axtar…').fill('Fuji');
    await wait(p, 300);
    await ddPick(p, 'Fuji — ');
    await wait(p, 300);
    await body(p).locator('input[placeholder="0"]').fill('10');
    await body(p).locator('input[placeholder="0.00"]').first().fill('2');
    await inp(p, 'müştəri axtar və ya yeni ad yaz…').click();
    await wait(p, 200);
    await ddPick(p, '');
    await body(p).getByRole('button', { name: 'Nisyə (borc)' }).click();
    await body(p).locator('input[type="date"]').nth(1).fill('2026-12-30');
    await wait(p, 300);
    show('P-0 off', { box: await taraBox(p), save: await save(p) });
  });
  await step('on', async () => {
    await body(p).getByText(TARA).click();
    await wait(p);
    show('P-1 on', { box: await taraBox(p), save: await save(p) });
  });
  await step('focus + Tab', async () => {
    await qty(p).focus();
    await p.keyboard.press('Tab');
    await wait(p);
    show('P-2 focus+Tab', { msgs: (await taraBox(p)).msgs, save: await save(p) });
  });
  for (const v of ['0', '2.5', '20', '20.004', '21']) {
    await step(`qty ${v}`, async () => {
      await qty(p).fill(v);
      await wait(p, 300);
      const b = await taraBox(p);
      show(`P-3 qty «${v}»`, { msgs: b.msgs.filter((m) => !/^«Qayıdır»/.test(m)), save: await save(p) });
    });
  }
  await step('Qayıtmır 2.5', async () => {
    await qty(p).fill('2.5');
    await body(p).getByRole('button', { name: 'Qayıtmır' }).first().click();
    await wait(p);
    show('P-4 Qayıtmır 2.5', (await taraBox(p)).msgs.filter((m) => !/^«Qayıdır»/.test(m)));
    await body(p).getByRole('button', { name: 'Qayıdır' }).first().click();
    await wait(p);
  });
  await step('same type twice', async () => {
    await qty(p).fill('15');
    await body(p).getByRole('button', { name: 'Tara sətri' }).click();
    await wait(p);
    await qty(p, 1).fill('15');
    await wait(p);
    const b = await taraBox(p);
    show('P-5 same type 15 + 15 of 20', { rows: b.rows.map((r) => [r.type, r.qty, r.bal]), msgs: b.msgs.filter((m) => !/^«Qayıdır»/.test(m)), save: await save(p) });
    await body(p).locator('button[title="Sətri sil"]').last().click();
    await wait(p);
  });
  await step('farm change with a typed line', async () => {
    await qty(p).fill('5');
    const farmSel = body(p).locator('select').first();
    show('P-6 farm options', await farmSel.evaluate((s) => [...s.options].map((o) => o.text)));
    await farmSel.selectOption({ label: 'Şamaxı Bağı' });
    await wait(p, 600);
    const b = await taraBox(p);
    show('P-6 after farm Şamaxı', { rows: b.rows, msgs: b.msgs.filter((m) => !/^«Qayıdır»/.test(m)), save: await save(p) });
    await farmSel.selectOption({ label: 'Quba Bağı' });
    await wait(p, 600);
  });
  await step('layout', async () => show('P-7 layout', await taraBox(p)));
  await step('Escape', async () => {
    await p.keyboard.press('Escape');
    await wait(p, 500);
    show('P-8 Escape keeps the drawer', !!(await modal(p)));
  });
} finally {
  await browser.close();
}
