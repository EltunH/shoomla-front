// Gate FW-01b (round 1): is the dialog farm (and with it the today line) kept across a «Jurnal» round trip and a header
// farm round trip, both sides; app also: «Təsdiqlə» on the second orchard's pending day under «Bütün bağlar».
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fw/gate-fw01b/keep.mjs [proto|app]
import { chromium, openApp, openProto, show } from '../../a3-sz/gate-s1/lib.mjs';
import { protoFarm, protoNav } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const pause = (p, ms = 500) => p.waitForTimeout(ms);
const d0 = new Date();
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ago = (n) => { const d = new Date(d0); d.setDate(d.getDate() - n); return iso(d); };
const browser = await chromium.launch();
try {
  if (side === 'proto') {
    const QAS = 'uf1792578915586';
    const mutate = (u) => { u.userAttendance.unshift({ id: 'gate-k1', date: iso(d0), farm: QAS, staff: ['QA-S Əli Həsənov'], gm: [{ cat: 'QA-S Dəvəçi briqadası', gender: 'Kişi', count: 3 }], note: '', who: 'Gate QAS', when: '08.11.2026 08:00' }); };
    const p = await openProto(browser, 1280, { mutate, noNav: true });
    p.on('dialog', (d) => d.dismiss());
    await protoNav(p, 1280, 'Sahə işləri');
    await protoFarm(p, 'Bütün bağlar');
    const tab = () => p.locator('button', { hasText: /^Davamiyyət tabeli$/ }).click();
    const todayLine = () => p.evaluate(() => { const l = document.body.innerText.split('\n').map((t) => t.trim()); return l[l.indexOf('Günlük davamiyyət — «bu gün gələnlər»') + 1]; });
    const dlgFarm = async () => { await p.locator('button', { hasText: /^Davamiyyət yaz$/ }).click(); await pause(p); const v = await p.locator('.agri-modal-card select').first().evaluate((s) => s.options[s.selectedIndex].text); await p.locator('.agri-modal-card button', { hasText: /^Ləğv et$/ }).click(); await pause(p); return v; };
    await tab(); await pause(p);
    await p.locator('button', { hasText: /^Davamiyyət yaz$/ }).click(); await pause(p);
    await p.locator('.agri-modal-card select').first().selectOption(QAS); await pause(p);
    await p.locator('.agri-modal-card input[type=date]').fill(ago(1)); await pause(p);
    await p.locator('.agri-modal-card button', { hasText: /^Ləğv et$/ }).click(); await pause(p);
    show('K1 proto today line after picking QA-SEZON', await todayLine());
    await p.locator('button', { hasText: /^Jurnal$/ }).click(); await pause(p);
    await tab(); await pause(p);
    show('K2 proto after Jurnal round trip: today line', await todayLine());
    await p.locator('button', { hasText: /^Davamiyyət yaz$/ }).click(); await pause(p);
    show('K2b proto dialog farm / date', await p.evaluate(() => [document.querySelector('.agri-modal-card select')?.selectedOptions[0]?.text, document.querySelector('.agri-modal-card input[type=date]')?.value]));
    await p.locator('.agri-modal-card button', { hasText: /^Ləğv et$/ }).click(); await pause(p);
    await protoFarm(p, 'Quba Bağı'); await pause(p);
    show('K3 proto on Quba Bağı: today line', await todayLine());
    await protoFarm(p, 'Bütün bağlar'); await pause(p);
    await tab().catch(() => {}); await pause(p);
    show('K4 proto back on Bütün bağlar: today line', await todayLine());
    show('K4b proto dialog farm', await dlgFarm());
  } else {
    const p = await openApp(browser, 1280, 'sahib@shoomla.az', '/field-work');
    await p.evaluate(async () => {
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/src\/mocks\/db\.ts/.test(n));
      const { db } = await import(url);
      const d = new Date(); d.setDate(d.getDate() - 2);
      const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const f2 = db.attendanceDays.find((a) => a.farmId === 'f2');
      db.attendanceDays.push({ ...f2, id: 'gate-f2-pending', day, staffIds: ['emp-f2-1'], crews: [], status: 'PENDING', updatedByName: 'Rəşad Hüseynov', approvedByName: null, approvedAt: null });
    });
    const allFarms = async () => { await p.locator('button[aria-label^="Bağ seçimi:"]').click(); await pause(p, 300); await p.getByRole('menuitemradio', { name: /^Bütün bağlar/ }).click(); await pause(p, 1000); };
    const quba = async () => { await p.locator('button[aria-label^="Bağ seçimi:"]').click(); await pause(p, 300); await p.getByRole('menuitemradio', { name: /^Quba Bağı/ }).click(); await pause(p, 1000); };
    const tab = async () => { await p.getByRole('button', { name: 'Davamiyyət tabeli' }).click(); await pause(p, 1200); };
    const todayLine = () => p.locator('main').evaluate((e) => { const l = e.innerText.split('\n').map((t) => t.trim()).filter(Boolean); return l[l.findIndex((t) => /^Günlük davamiyyət/.test(t)) + 1]; });
    const badge = () => p.locator('main').evaluate((e) => e.innerText.split('\n').map((t) => t.trim()).filter((t) => /təsdiq gözləyir$/.test(t)));
    await allFarms(); await tab();
    await p.getByRole('button', { name: 'Davamiyyət yaz' }).click(); await pause(p);
    const d = p.getByRole('dialog');
    await d.getByRole('combobox', { name: 'Bağ' }).selectOption('f2'); await pause(p);
    await d.locator('input[type=date]').fill(ago(1)); await pause(p);
    await d.getByRole('button', { name: 'Ləğv et' }).click(); await pause(p);
    show('K1 app today line after picking Şamaxı', await todayLine());
    await p.getByRole('button', { name: 'Jurnal' }).click(); await pause(p);
    await tab();
    show('K2 app after Jurnal round trip: today line', await todayLine());
    await p.getByRole('button', { name: 'Davamiyyət yaz' }).click(); await pause(p);
    show('K2b app dialog farm / date', await p.getByRole('dialog').evaluate((e) => [e.querySelector('select')?.selectedOptions[0]?.text, e.querySelector('input[type=date]')?.value]));
    await p.getByRole('dialog').getByRole('button', { name: 'Ləğv et' }).click(); await pause(p);
    await quba(); await tab().catch(() => {});
    show('K3 app on Quba Bağı: today line', await todayLine());
    await allFarms(); await tab().catch(() => {});
    show('K4 app back on Bütün bağlar: today line', await todayLine());
    // approve the Şamaxı pending day
    show('K5 badge before approve', await badge());
    await p.getByRole('button', { name: 'Davamiyyət yaz' }).click(); await pause(p);
    const d2 = p.getByRole('dialog');
    await d2.getByRole('combobox', { name: 'Bağ' }).selectOption('f2'); await pause(p);
    await d2.locator('input[type=date]').fill(ago(2)); await pause(p, 800);
    await d2.getByRole('button', { name: 'Təsdiqlə' }).click(); await pause(p, 1200);
    show('K6 after approve: dialog banner', (await d2.innerText()).split('\n').filter((t) => /qeydi göstərilir|TƏSDİQİ|təsdiqləndi/.test(t)));
    show('K6b toast', await p.evaluate(() => [...document.querySelectorAll('li')].map((e) => e.innerText.trim()).filter((t) => /təsdiqləndi/.test(t))));
    await d2.getByRole('button', { name: 'Ləğv et' }).click(); await pause(p, 800);
    show('K7 badge after approve', await badge());
  }
} finally {
  await browser.close();
}
