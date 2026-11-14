// S3 B19a / B19b inventory drafts (FW-05, FW-06) on the prototype with the owner data: the entry detail «KİM» cells
// («Məsul şəxs», «Səhər yazan», «Tamamlayan», «Tapşırıq verən», one cell per linked finance record), the
// «NƏTİCƏ NORMADAN AŞAĞIDIR» block, the dose line and the journal chip tooltips («norma altı», «doza kənarı»).
// Maps: wiki/prototype/Field Work Detail Logic.md §3.4, §3.9, §3.10; Field Work Journal Logic.md §6.
// Synthetic entries (this page's localStorage only, never the owner file): Sİ-990 pending (copy of Sİ-093, no flags),
// Sİ-991 below-norm with no heads and no workers, Sİ-992 below-norm without figures, Sİ-993 dose with solution, tanks,
// two items, no limit and no reason. The owner data has none of these states.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b19/detail-proto.mjs [width] [role]
//   role: sahib | operator | aqronom | baxis | muhasib
import { chromium, openFin, show, toasts } from '../fin-a/lib.mjs';
import { protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const role = process.argv[3] ?? 'sahib';
const EMAIL = {
  sahib: 'sahib@agroshefa.az',
  operator: 'resad@agroshefa.az',
  aqronom: 'aqronom@agroshefa.az',
  baxis: 'qa-baxis@qa.az',
  muhasib: 'test@agroshefa.az',
};

function mutate(u) {
  const base = u.fwList.find((w) => w.docNo === 'Sİ-093');
  const strip = ({ water, normaAlti, dozaKen, phiKen, phiDone, actualQty, ...rest }) => rest;
  const b = strip(base);
  u.fwList = [
    { ...b, id: 'zz990-0', docNo: 'Sİ-990', date: '05.11.2026', status: 'gözləyir', actual: '' },
    { ...b, id: 'zz991-0', docNo: 'Sİ-991', date: '04.11.2026', workers: [], pay: [], monthly: false, normaAlti: { reason: 'syn heads0', val: 3.25, avg: 5, unit: 'kq', src: 'median', n: 7 } },
    { ...b, id: 'zz992-0', docNo: 'Sİ-992', date: '04.11.2026', type: 'Budama', normaAlti: { reason: '' } },
    { ...b, id: 'zz993-0', docNo: 'Sİ-993', date: '04.11.2026', type: 'Dərmanlama', solL: 250, tankN: 3,
      dozaKen: { items: [{ name: 'Syn A', act: 1.5, norm: 1.2, u: 'L/ha', pct: 25 }, { name: 'Syn B', act: 0.5, norm: 1, u: 'kq/ha', pct: -50 }] } },
    ...u.fwList,
  ];
}

const browser = await chromium.launch();
const p = await openFin(browser, width, { email: EMAIL[role], mutate, noNav: true });
const nav = await p.locator('.agri-nav', { hasText: 'Sahə işləri' }).count().catch(() => 0);
if (width >= 820 && !nav) { show('nav Sahə işləri', 'absent'); await browser.close(); process.exit(0); }
try { await protoNav(p, width, 'Sahə işləri'); } catch (e) { show('nav Sahə işləri', 'absent (' + e.message.split('\n')[0] + ')'); await browser.close(); process.exit(0); }
// «Bütün bağlar» when the role has it.
try {
  await p.locator('header button, button').filter({ hasText: /Quba Bağı|Bütün bağlar|QA-SEZON/ }).first().click({ timeout: 2000 });
  await p.waitForTimeout(300);
  const all = p.getByText('Bütün bağlar', { exact: true });
  if (await all.count()) { await all.last().click(); await p.waitForTimeout(700); show('farm', 'Bütün bağlar'); }
  else { await p.keyboard.press('Escape'); show('farm', 'no «Bütün bağlar» option'); }
} catch { show('farm', 'switcher not clickable'); }
await p.getByRole('button', { name: 'Təmizlə' }).first().click().catch(() => show('clear', 'no Təmizlə'));
await p.waitForTimeout(400);

const q = p.locator('input[placeholder="axtar: sənəd №, iş, kvartal, briqada…"]');
async function row(doc) {
  await q.fill(doc);
  await p.waitForTimeout(350);
  const r = p.locator('tr', { hasText: doc }).first();
  return (await r.count()) ? r : null;
}
const detail = () =>
  p.evaluate(() => {
    const head = [...document.querySelectorAll('div')].find((d) => d.innerText.trim() === 'KİM — tapşırıq · məsuliyyət · icra · ödəniş' && d.offsetParent);
    if (!head) return null;
    const grid = head.nextElementSibling;
    const cells = [...grid.children].filter((c) => c.tagName === 'DIV').map((c) => [...c.children].map((s) => s.innerText.trim()).join(' | '));
    const box = (title) => {
      const t = [...document.querySelectorAll('span')].find((s) => s.offsetParent && s.innerText.trim().startsWith(title));
      if (!t) return null;
      let b = t; while (b && !/rgb\(255, 251, 235\)/.test(getComputedStyle(b).backgroundColor)) b = b.parentElement;
      return (b || t).innerText.split('\n').map((x) => x.trim()).filter(Boolean);
    };
    const card = head.closest('.agri-modal-card');
    return {
      title: card?.firstElementChild?.innerText.replace(/\n+/g, ' | '),
      kim: cells,
      norm: box('NƏTİCƏ NORMADAN AŞAĞIDIR'),
      dose: box('Doza kənarı (±'),
      buttons: [...card.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim()),
    };
  });

const docs = (process.env.DOCS ?? 'Sİ-990,Sİ-074,Sİ-076,Sİ-049,Sİ-092,Sİ-084,Sİ-064,Sİ-037,Sİ-071,Sİ-093,Sİ-086,Sİ-055,Sİ-042,Sİ-091,Sİ-991,Sİ-992,Sİ-087,Sİ-047,Sİ-993').split(',');
for (const doc of docs) {
  const r = await row(doc);
  if (!r) { show(`${doc}`, 'row not in journal'); continue; }
  const chips = await r.locator('td span[title]').evaluateAll((s) => s.map((x) => `${x.innerText.trim()} :: ${x.title}`));
  show(`${doc} chips`, chips);
  await r.locator('button[title="Ətraflı bax"]').click();
  await p.waitForTimeout(450);
  show(`${doc} detail`, await detail());
  if (doc === 'Sİ-990') {
    await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    show('esc keeps detail', Boolean(await detail()));
    await p.mouse.click(3, 3); await p.waitForTimeout(250);
    show('outside click keeps detail', Boolean(await detail()));
  }
  await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
  await p.waitForTimeout(250);
}
show('toasts', await toasts(p));
await browser.close();
