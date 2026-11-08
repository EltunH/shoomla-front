// Gate finance-driver-pay-record, prototype side (owner data). Maliyyə › Məsrəf on an orchard: the driver records
// (MS-072 / MS-078 hourly on Quba Bağı, MS-083 daily on QA-SEZON), their row cells, buttons (title, colours), the year
// total, a search for the driver name; then the row's detail modal.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-m/gate-driver/proto.mjs <farm> <width> <email|sahib> <doc...>
import { chromium, openFin, modal, show, LOGINS } from '../../fin-a/lib.mjs';

const [farm = 'Quba Bağı', w = '1280', who = 'sahib', ...docs] = process.argv.slice(2);
const email = LOGINS[who] ?? who;
const browser = await chromium.launch();
try {
  const p = await openFin(browser, Number(w), { email, tab: 'Məsrəf', farm });
  const head = (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 30);
  show('H main head', head);
  const rowInfo = (doc) =>
    p.evaluate((doc) => {
      const rows = [...document.querySelectorAll('main tr.agri-row, main .agri-row')].filter((r) => r.offsetParent && r.innerText.includes(doc));
      return rows.map((r) => ({
        tag: r.tagName,
        title: r.title,
        cells: [...(r.tagName === 'TR' ? r.children : r.querySelectorAll(':scope > *'))].map((c) => c.innerText.replace(/\s+/g, ' ').trim()),
        buttons: [...r.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => {
          const c = getComputedStyle(b);
          const rr = b.getBoundingClientRect();
          return `${b.innerText.trim() || '(icon)'} | title=${b.title} | ${c.backgroundColor} ${c.color} ${Math.round(rr.width)}x${Math.round(rr.height)}`;
        }),
      }));
    }, doc);
  for (const doc of docs) {
    if (doc.startsWith('q=')) {
      const q = p.locator('main input[placeholder*="axtar"]').first();
      await q.fill(doc.slice(2));
      await p.waitForTimeout(700);
      const lines = await p.locator('main tr.agri-row, main .agri-row').evaluateAll((rs) => rs.filter((r) => r.offsetParent).map((r) => r.innerText.replace(/\s+/g, ' ').trim().slice(0, 200)));
      show(`S search ${doc}`, lines);
      show('S head after search', (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter((x) => /cəm|qeyd|₼/.test(x)).slice(0, 12));
      await q.fill('');
      await p.waitForTimeout(500);
      continue;
    }
    if (doc.startsWith('pay=')) {
      const d = doc.slice(4);
      const q = p.locator('main input[placeholder*="axtar"]').first();
      await q.fill(d);
      await p.waitForTimeout(700);
      const row = p.locator('main tr.agri-row').filter({ hasText: d }).first();
      await row.getByRole('button', { name: 'Ödə', exact: true }).click();
      await p.waitForTimeout(800);
      const m = await modal(p);
      show(`P pay ${d}`, m && { ...m, text: m.text.slice(0, 16) });
      await p.getByRole('button', { name: 'İmtina', exact: true }).last().click().catch(() => {});
      await p.waitForTimeout(300);
      await q.fill('');
      await p.waitForTimeout(400);
      continue;
    }
    if (doc === 'all') {
      show('A main', (await p.locator('main').innerText()).split(String.fromCharCode(10)).map((x) => x.trim()).filter(Boolean));
      continue;
    }
    if (doc.startsWith('open=')) {
      const d = doc.slice(5);
      const row = p.locator('main tr.agri-row, main .agri-row').filter({ hasText: d }).first();
      await row.click();
      await p.waitForTimeout(800);
      show(`D detail ${d}`, await modal(p));
      await p.keyboard.press('Escape');
      await p.waitForTimeout(300);
      const close = p.getByRole('button', { name: 'Bağla', exact: true });
      if (await close.count()) await close.last().click().catch(() => {});
      await p.waitForTimeout(300);
      continue;
    }
    show(`R ${doc}`, await rowInfo(doc));
  }
} finally {
  await browser.close();
}
