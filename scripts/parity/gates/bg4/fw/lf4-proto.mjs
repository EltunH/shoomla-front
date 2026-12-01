// S3 LF4 (group LF, audit FW-22): the plan drawer «Yeni əməliyyat» «Bağ» select and the info line on the prototype with
// the owner's data: options, enabled state, a farm change (kvartal line, machine, aqreqat, driver, workers), the same
// farm again, «Bütün bağlar» (default orchard), a scoped Operator, phone; the info line bold parts. Nothing is saved.
// Map: wiki/prototype/Field Work Drawer Logic.md (P:5216, P:14122, P:16653-16655, P:5358).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-lf/lf4-proto.mjs [width] [part]
//   part: farm | allfarms | roles | all (default)
import { chromium, openAs, nav, farm, drawer, show, wait, LOGINS, navs } from '../../../s3-lf/lf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part === x;
const browser = await chromium.launch();
const FW = 'Sahə işləri';
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

const openDrawer = async (p) => { await p.getByRole('button', { name: /Yeni iş qeydi/ }).first().click(); await wait(p, 800); };
/** The «Bağ» select is the first select of the drawer body (P:5216). */
const farmSelect = (p) => p.locator('.agri-drawer-body select').first();
const infoLine = (p) =>
  p.evaluate(() => {
    const s = [...document.querySelectorAll('.agri-drawer-body span')].find((e) => /^Axşam faktı/.test(e.innerText.trim()));
    return s ? { text: s.innerText, html: s.innerHTML.replace(/\s+/g, ' '), bold: [...s.querySelectorAll('b')].map((b) => `${b.innerText}|${getComputedStyle(b).fontWeight}`) } : null;
  });

try {
  if (on('farm')) {
    const p = await openAs(browser, width);
    await nav(p, width, FW);
    await step('F0', async () => {
      await openDrawer(p);
      const d = await drawer(p);
      show('F0 drawer', { box: d?.box, head: d?.head, selects: d?.selects?.slice(0, 3) });
      show('F0 farm select', await farmSelect(p).evaluate((s) => ({ disabled: s.disabled, value: s.value, options: [...s.options].map((o) => `${o.value}=${o.text}`) })));
      show('F0 info line', await infoLine(p));
    });
    await step('F1', async () => {
      // Pick a machine first when there is one, so the change shows what it clears (P:14122).
      const sel = await p.locator('.agri-drawer-body select').evaluateAll((a) => a.map((s, i) => `${i}: ${s.value} | ${[...s.options].slice(0, 6).map((o) => o.text).join(' / ')}`));
      show('F1 selects before the change', sel);
      const opts = await farmSelect(p).evaluate((s) => [...s.options].map((o) => o.value));
      const other = opts.find((v) => v !== (opts[0] ?? ''));
      await farmSelect(p).selectOption(other); await wait(p, 600);
      const d = await drawer(p);
      show(`F1 after «Bağ» → ${other}`, { selects: d?.selects, text: d?.text?.slice(0, 30) });
    });
    await step('F2', async () => {
      const v = await farmSelect(p).inputValue();
      await farmSelect(p).selectOption(v); await wait(p, 400);
      show('F2 same orchard again', (await drawer(p))?.selects?.slice(0, 3));
    });
    await step('F3', async () => {
      await p.keyboard.press('Escape'); await wait(p, 300);
      show('F3 after Escape open', Boolean(await drawer(p)));
    });
    await p.context().close();
  }

  if (on('allfarms')) {
    const p = await openAs(browser, width);
    await nav(p, width, FW);
    await step('A', async () => {
      await farm(p, width, 'Bütün bağlar');
      show('A «Yeni iş qeydi» buttons', await p.getByRole('button', { name: /Yeni iş qeydi/ }).count());
      await openDrawer(p);
      show('A farm select', await farmSelect(p).evaluate((s) => ({ disabled: s.disabled, value: s.value, options: [...s.options].map((o) => `${o.value}=${o.text}`) })));
    });
    await p.context().close();
  }

  if (on('roles')) {
    for (const email of [LOGINS.operator, LOGINS.qaOperator, LOGINS.qaAqronom, LOGINS.qaBaxis]) {
      await step(`R ${email}`, async () => {
        const p = await openAs(browser, width, email);
        const has = (await navs(p)).some((n) => n.includes(FW));
        show(`R ${email} fw nav`, has);
        if (has) {
          await nav(p, width, FW);
          const n = await p.getByRole('button', { name: /Yeni iş qeydi/ }).count();
          show(`R ${email} «Yeni iş qeydi»`, n);
          if (n) {
            await openDrawer(p);
            show(`R ${email} farm select`, await farmSelect(p).evaluate((s) => ({ disabled: s.disabled, value: s.value, options: [...s.options].map((o) => `${o.value}=${o.text}`) })));
          }
        }
        await p.context().close();
      });
    }
  }
} finally {
  await browser.close();
}
