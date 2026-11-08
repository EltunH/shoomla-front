// Gate FW-01b (round 1), prototype: the order of names and day-wage rows in a «Bütün bağlar» merged day row. In-memory
// probe: today written on Quba Bağı and QA-SEZON with names and categories stored out of alphabetical order.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fw/gate-fw01b/order.mjs
import { chromium, openProto, show } from '../../a3-sz/gate-s1/lib.mjs';
import { protoFarm, protoNav } from '../../a3-pl/gate/h.mjs';

const d0 = new Date();
const iso = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}-${String(d0.getDate()).padStart(2, '0')}`;
const mutate = (u) => {
  u.userAttendance.unshift(
    { id: 'gate-o1', date: iso, farm: 'f1', staff: ['Mirzə Hüseynli', 'Elnur Məmmədov'], gm: [{ cat: 'Qonaqkənddən', gender: 'Kişi', count: 2 }, { cat: 'Alətli işçi', gender: 'Kişi', count: 1 }], note: '', who: 'Gate', when: '08.11.2026 08:00' },
    { id: 'gate-o2', date: iso, farm: 'uf1792578915586', staff: ['QA-S Vəli Quliyev', 'QA-S Elvin Rzayev'], gm: [{ cat: 'Həmyəlidən gələnlər', gender: 'Kişi', count: 3 }], note: '', who: 'Gate', when: '08.11.2026 08:00' },
  );
};
const browser = await chromium.launch();
try {
  const p = await openProto(browser, 1280, { mutate, noNav: true });
  await protoNav(p, 1280, 'Sahə işləri');
  await protoFarm(p, 'Bütün bağlar');
  await p.locator('button', { hasText: /^Davamiyyət tabeli$/ }).click();
  await p.waitForTimeout(700);
  const l = await p.evaluate(() => document.body.innerText.split('\n').map((t) => t.trim()).filter(Boolean));
  const g = l.indexOf('Günlük tabel');
  show('O1 merged today row', l.slice(g, g + 6));
} finally {
  await browser.close();
}
