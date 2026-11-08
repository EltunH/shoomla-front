// Gate FW-01b round 2: the controls that read the changed data on ONE orchard (header Quba Bağı): today line, the
// dialog's last day across a «Jurnal» round trip, the merged-text order of the day rows, the staff modal.
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-fw01b/single.mjs [proto|app] [width]
import { chromium, openApp, openProto, show } from '../../a3-sz/gate-s1/lib.mjs';
import { protoNav } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const pause = (p, ms = 600) => p.waitForTimeout(ms);
const d0 = new Date();
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ago = (n) => { const d = new Date(d0); d.setDate(d.getDate() - n); return iso(d); };
const browser = await chromium.launch();
try {
  if (side === 'proto') {
    const mutate = (u) => { u.userAttendance.unshift({ id: 'gate-s1', date: iso(d0), farm: 'f1', staff: ['Mirzə Hüseynli', 'Elnur Məmmədov'], gm: [{ cat: 'Qonaqkənddən', gender: 'Kişi', count: 2 }, { cat: 'Alətli işçi', gender: 'Qadın', count: 1.5 }], note: '', who: 'Gate', when: '08.11.2026 08:00' }); };
    const p = await openProto(browser, width, { mutate, noNav: true });
    await protoNav(p, width, 'Sahə işləri');
    const tab = async () => { await p.locator('button', { hasText: /^Davamiyyət tabeli$/ }).click(); await pause(p); };
    const lines = () => p.evaluate(() => document.body.innerText.split('\n').map((t) => t.trim()).filter(Boolean));
    await tab();
    let l = await lines();
    show('S1 proto today line (Quba)', l[l.indexOf('Günlük davamiyyət — «bu gün gələnlər»') + 1]);
    const g = l.indexOf('Günlük tabel');
    show('S2 proto today row', l.slice(g + 1, g + 6));
    await p.locator('button', { hasText: /^Davamiyyət yaz$/ }).click(); await pause(p);
    await p.locator('.agri-modal-card input[type=date]').fill(ago(1)); await pause(p);
    await p.locator('.agri-modal-card button', { hasText: /^Ləğv et$/ }).click(); await pause(p);
    await p.locator('button', { hasText: /^Jurnal$/ }).click(); await pause(p);
    await tab();
    await p.locator('button', { hasText: /^Davamiyyət yaz$/ }).click(); await pause(p);
    show('S3 proto dialog day after Jurnal round trip', await p.locator('.agri-modal-card input[type=date]').inputValue());
  } else {
    const p = await openApp(browser, width, 'sahib@shoomla.az', '/field-work');
    await p.evaluate(async () => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/mocks\/db\.ts/.test(n));
      const { db } = await import(url);
      // Quba's today record: two staff stored out of name order, a female crew with a decimal count.
      const rec = db.attendanceDays.find((a) => a.id === 'att-f1-today');
      rec.staffIds = ['emp-f1-3', 'emp-f1-1'];
      rec.crews = [{ categoryId: 'wc-f1-qonaqkend', gender: 'MALE', count: 2 }, { categoryId: 'wc-f1-aletli', gender: 'FEMALE', count: 1 }];
    });
    const lines = () => p.locator('main').evaluate((e) => e.innerText.split('\n').map((t) => t.trim()).filter(Boolean));
    const tab = async () => { await p.getByRole('button', { name: 'Davamiyyət tabeli' }).click(); await pause(p, 1200); };
    await tab();
    let l = await lines();
    show('S1 app today line (Quba)', l[l.findIndex((t) => /^Günlük davamiyyət/.test(t)) + 1]);
    const g = l.indexOf('Günlük tabel');
    show('S2 app today row', l.slice(g + 1, g + 6));
    const s = l.findIndex((t) => t.startsWith('Günəmuzd — kateqoriya-cins'));
    await p.locator('#attendance-month').fill('2026-10'); await pause(p, 1200);
    l = await lines();
    const c = l.findIndex((t) => t.startsWith('Günəmuzd — kateqoriya-cins'));
    show('S2b app Oct day-wage card (Quba)', l.slice(c + 2, c + 22));
    const g2 = l.indexOf('Günlük tabel');
    show('S2c app Oct day rows (Quba)', l.slice(g2 + 1, g2 + 16));
    await p.locator('section button', { hasText: 'Elşən Quliyev' }).first().click(); await pause(p);
    show('S4 app staff modal Elşən (Oct)', (await p.getByRole('dialog').innerText()).split('\n').filter((t) => t && !/^\d{1,2}$/.test(t.trim())));
    await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).last().click(); await pause(p);
    await p.getByRole('button', { name: 'Davamiyyət yaz' }).click(); await pause(p);
    await p.getByRole('dialog').locator('input[type=date]').fill(ago(1)); await pause(p);
    await p.getByRole('dialog').getByRole('button', { name: 'Ləğv et' }).click(); await pause(p);
    await p.getByRole('button', { name: 'Jurnal' }).click(); await pause(p);
    await tab();
    await p.getByRole('button', { name: 'Davamiyyət yaz' }).click(); await pause(p);
    show('S3 app dialog day after Jurnal round trip', await p.getByRole('dialog').locator('input[type=date]').inputValue());
    // save on that day, reopen: same day kept after a save
    await p.getByRole('dialog').getByPlaceholder('qeyd (istəyə bağlı)').fill('gate');
    await p.getByRole('dialog').getByRole('button', { name: 'Saxla' }).click(); await pause(p, 1200);
    await p.getByRole('button', { name: 'Davamiyyət yaz' }).click(); await pause(p);
    show('S5 app dialog day after a save', await p.getByRole('dialog').locator('input[type=date]').inputValue());
    show('S5b banner', (await p.getByRole('dialog').innerText()).split('\n').filter((t) => /qeydi göstərilir|DÜZƏLİŞ|GÖZLƏYİR/.test(t)));
    show('S6 scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
  }
} finally {
  await browser.close();
}
