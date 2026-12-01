// S3 LF3 (group LF, audit FW-15, FW-16, FW-20): Sahə işləri on the prototype with the owner's data: the staff sheet
// sub line (driver clause), the staff rows of a driver, the staff month modal (width, legend squares, calendar of a
// driver, Escape / outside click), and the «Tamamla» footer note. Read only (no save).
// Maps: wiki/prototype/Field Work Attendance Logic.md §3, §6 (P:1290-1305, P:1337-1360, P:14533-14546), Field Work
// Complete Logic.md footer (P:4966).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-lf/lf3-proto.mjs [width] [part]
//   part: staff | complete | roles | all (default)
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, openAs, nav, mainLines, modal, show, wait, LOGINS, navs } from '../../../s3-lf/lf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part === x;
const browser = await chromium.launch();
const FW = 'Sahə işləri';
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

const toSheet = async (p, month) => {
  await nav(p, width, FW);
  await p.locator('button', { hasText: /^Davamiyyət tabeli$/ }).click(); await wait(p, 600);
  await p.locator('input[type=month]').fill(month); await wait(p, 600);
};
/** The legend line of the open modal: its text, the «■» squares' colours, the cell colours with their titles. */
const legend = (p) =>
  p.evaluate(() => {
    const card = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1);
    if (!card) return null;
    const leg = [...card.querySelectorAll('div')].find((d) => /boş — qeyd yox/.test(d.innerText) && d.children.length < 8);
    const cells = [...card.querySelectorAll('div, span')].filter((e) => { const r = e.getBoundingClientRect(); return Math.round(r.width) === 32 && Math.round(r.height) === 32; });
    return {
      legend: leg ? { text: leg.innerText, font: `${getComputedStyle(leg).fontSize} ${getComputedStyle(leg).color}`, squares: [...leg.querySelectorAll('span, b')].map((s) => `${s.innerText}|${getComputedStyle(s).color}`) } : null,
      cells: cells.map((c) => `${c.innerText.trim()}:${getComputedStyle(c).backgroundColor}:${c.title}`).filter((t) => !/rgb\(248, 250, 252\)/.test(t)),
    };
  });

try {
  if (on('staff')) {
    for (const month of ['2026-10', '2026-08']) {
      const p = await openAs(browser, width);
      await step(`S ${month}`, async () => {
        await toSheet(p, month);
        const l = await mainLines(p, 200);
        show(`S ${month} staff sub line`, l.filter((t) => /^İşdə-günlər/.test(t)));
        const i = l.findIndex((t) => /^Daimi işçilər/.test(t));
        show(`S ${month} staff rows`, l.slice(i, i + 26));
      });
      if (month === '2026-10') {
        for (const name of ['Bəxtiyar', 'Mirzə']) {
          await step(`M ${name}`, async () => {
            await p.locator('.agri-row', { hasText: name }).first().click(); await wait(p, 600);
            const m = await modal(p);
            show(`M ${name} modal`, { box: m?.box, z: m?.z, text: m?.text });
            show(`M ${name} legend + cells`, await legend(p));
            await p.keyboard.press('Escape'); await wait(p, 300);
            show(`M ${name} after Escape open`, Boolean(await modal(p)));
            await p.mouse.click(5, 5); await wait(p, 300);
            show(`M ${name} after outside click open`, Boolean(await modal(p)));
            await p.locator('.agri-modal-card button', { hasText: /^Bağla$/ }).click(); await wait(p, 300);
          });
        }
      }
      await p.context().close();
    }
  }

  if (on('complete')) {
    // The owner export has no pending entry: clone Sİ-068 (Quba, Suvarma) as «gözləyir» today into a copy of the export
    // in the OS temp dir (as scripts/parity/fw/complete.mjs does), then open the prototype on that copy.
    const src = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
    const u = typeof src['agriUserData.v1'] === 'string' ? JSON.parse(src['agriUserData.v1']) : src['agriUserData.v1'];
    const base = u.fwList.find((w) => w.docNo === 'Sİ-068');
    const { actual, actualQty, diff, water, mats, cancelled, attendees, ...rest } = base;
    void actual; void actualQty; void diff; void water; void mats; void cancelled; void attendees;
    const today = new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 10).split('-').reverse().join('.');
    u.fwList = [{ ...rest, id: '920300000000-0', docNo: 'Sİ-203', status: 'gözləyir', date: today, groupId: 920300000000, groupN: 1 }, ...u.fwList];
    const tmp = join(tmpdir(), 'lf3-complete-seed.json');
    writeFileSync(tmp, JSON.stringify({ ...src, 'agriUserData.v1': JSON.stringify(u) }));
    const own = process.env.SHOOMLA_OWNER_DATA;
    process.env.SHOOMLA_OWNER_DATA = tmp;
    const p = await openAs(browser, width);
    process.env.SHOOMLA_OWNER_DATA = own;
    await step('C', async () => {
      await nav(p, width, FW);
      const btn = p.getByRole('button', { name: 'Tamamla' });
      show('C Tamamla buttons', await btn.count());
      await btn.first().click(); await wait(p, 700);
      const m = await modal(p);
      show('C complete modal head', m?.text?.slice(0, 3));
      show('C footer note', m?.text?.filter((t) => /^Fakt yalnız/.test(t)));
      show('C footer note style', await p.evaluate(() => {
        const d = [...document.querySelectorAll('.agri-modal-card div')].find((e) => /^Fakt yalnız/.test(e.innerText.trim()) && e.children.length <= 2);
        if (!d) return null;
        const c = getComputedStyle(d);
        return { font: `${c.fontSize} ${c.color}`, gap: c.gap, icon: d.querySelector('svg, i')?.getAttribute('data-lucide') ?? d.querySelector('svg')?.getAttribute('class') };
      }));
    });
    await p.context().close();
  }

  if (on('roles')) {
    for (const email of [LOGINS.qaOperator, LOGINS.qaAqronom, LOGINS.qaBaxis]) {
      await step(`R ${email}`, async () => {
        const p = await openAs(browser, width, email);
        const has = (await navs(p)).some((n) => n.includes(FW));
        show(`R ${email} fw nav`, has);
        if (has) {
          await toSheet(p, '2026-10');
          show(`R ${email} staff sub line`, (await mainLines(p, 200)).filter((t) => /^İşdə-günlər/.test(t)));
        }
        await p.context().close();
      });
    }
  }
} finally {
  await browser.close();
}
