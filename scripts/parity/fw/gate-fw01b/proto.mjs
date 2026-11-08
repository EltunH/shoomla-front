// Gate FW-01b (round 1), prototype side: «Davamiyyət tabeli» under «Bütün bağlar» with the owner data.
// In-memory probes (owner file not written): a pending past day on QA-SEZON (in the window) and one on Quba Bağı
// (26.10), so the badge counts two orchards. Checks: today line, badge, sheet of 2026-11 / 2026-10 (19.10 has records on
// Quba and QA-SEZON), dialog farm select, note across a farm change, reopen farm, save on QA-SEZON, staff modal + entry
// click into the detail.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fw/gate-fw01b/proto.mjs [width]
import { chromium, openProto, show } from '../../a3-sz/gate-s1/lib.mjs';
import { protoFarm, protoNav } from '../../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const d0 = new Date();
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ago = (n) => { const d = new Date(d0); d.setDate(d.getDate() - n); return iso(d); };
const QAS = 'uf1792578915586';
const mutate = (u) => {
  u.userAttendance.unshift(
    { id: 'gate-p1', date: ago(2), farm: QAS, staff: ['QA-S Əli Həsənov'], gm: [], note: '', who: 'QA-S Operator Vüsal', when: '06.11.2026 09:00', pending: 1 },
    { id: 'gate-p2', date: '2026-10-26', farm: 'f1', staff: ['Elnur Məmmədov'], gm: [{ cat: 'Həmyəlidən gələnlər', gender: 'Kişi', count: 2 }], note: '', who: 'QA-S Operator Vüsal', when: '26.10.2026 09:00', pending: 1 },
  );
};

const pause = (p, ms = 400) => p.waitForTimeout(ms);
const viewLines = (p) => p.evaluate(() => {
  const v = document.querySelector('.agri-view') ?? document.body;
  return v.innerText.split('\n').map((t) => t.trim()).filter(Boolean);
});
const modal = (p) => p.evaluate(() => {
  const ov = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).backgroundColor === 'rgba(15, 23, 42, 0.44)');
  const root = ov.at(-1);
  if (!root) return null;
  const card = root.querySelector('.agri-modal-card') ?? root.firstElementChild;
  const r = card.getBoundingClientRect();
  return {
    box: `${Math.round(r.width)}x${Math.round(r.height)}`,
    text: card.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
    selects: [...card.querySelectorAll('select')].map((s) => ({ value: s.value, label: s.options[s.selectedIndex]?.text, options: [...s.options].map((o) => o.text), w: Math.round(s.getBoundingClientRect().width), fs: getComputedStyle(s).fontSize, pad: getComputedStyle(s).padding, br: getComputedStyle(s).borderRadius })),
    inputs: [...card.querySelectorAll('input')].map((i) => `${i.type}=${i.value}|${i.placeholder}`),
    scrollW: document.documentElement.scrollWidth,
  };
});
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed' && e.children.length < 4 && /saxlandı|yazıldı|gözləyir \(|təsdiqləndi|Dəyişiklik yoxdur/.test(e.innerText)).map((e) => e.innerText.trim()));
const farmSelect = (p) => p.locator('.agri-modal-card select').first();

const browser = await chromium.launch();
try {
  const p = await openProto(browser, width, { mutate, noNav: true });
  p.on('dialog', (d) => d.dismiss());
  await protoNav(p, width, 'Sahə işləri');
  await protoFarm(p, 'Bütün bağlar');
  await p.locator('button', { hasText: /^Davamiyyət tabeli$/ }).click();
  await pause(p, 700);
  const lines = await viewLines(p);
  const at = lines.indexOf('Günlük davamiyyət — «bu gün gələnlər»');
  show('P1 today card lines', lines.slice(at, at + 4));
  show('P1b header farm', await p.evaluate(() => [...document.querySelectorAll('button')].map((b) => b.innerText.trim()).filter((t) => /Bütün bağlar/.test(t)).slice(0, 2)));
  show('P2 sheet 2026-11', lines.slice(at + 4, at + 60));
  await p.locator('input[type=month]').fill('2026-10');
  await pause(p, 600);
  const oct = await viewLines(p);
  const s = oct.findIndex((t) => t.startsWith('Daimi işçilər — adbaad'));
  show('P3 sheet 2026-10', oct.slice(s, s + 120));
  const g = oct.indexOf('Günlük tabel');
  show('P3c day card 2026-10', oct.slice(g, g + 80));
  show('P3b scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));

  // staff modal: Bəxtiyar (Quba) then QA-S Nərgiz Əliyeva (QA-SEZON)
  for (const name of ['Bəxtiyar Vahabzadə', 'QA-S Nərgiz Əliyeva', 'Elnur Məmmədov']) {
    await p.locator('.agri-row', { hasText: name }).first().click();
    await pause(p, 500);
    const m = await modal(p);
    show(`P4 staff modal ${name}`, { box: m?.box, text: m?.text.filter((t) => !/^\d{1,2}$/.test(t)) });
    show(`P4 cells ${name}`, await p.evaluate(() => [...document.querySelectorAll('.agri-modal-card [title]')].filter((e) => e.title !== '—' && /^\d+$/.test(e.innerText.trim())).map((e) => `${e.innerText} ${e.title}`)));
    if (name === 'Bəxtiyar Vahabzadə') {
      await p.locator('.agri-modal-card .agri-row').first().click();
      await pause(p, 700);
      const det = await p.evaluate(() => {
        const fx = [...document.querySelectorAll('body *')].filter((e) => ['fixed'].includes(getComputedStyle(e).position) && e.getClientRects().length && (e.innerText || '').length > 40);
        return fx.at(-1)?.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 14) ?? null;
      });
      show('P5 detail after entry click', det);
      await p.keyboard.press('Escape');
      await pause(p);
      await p.locator('button', { hasText: /^(Bağla|×)$/ }).last().click().catch(() => {});
      await pause(p);
      show('P5b still on tab', await p.evaluate(() => /Günlük davamiyyət — «bu gün gələnlər»/.test(document.body.innerText)));
    } else {
      await p.locator('.agri-modal-card button', { hasText: /^Bağla$/ }).last().click();
      await pause(p);
    }
  }

  // dialog
  await p.locator('button', { hasText: /^Davamiyyət yaz$/ }).click();
  await pause(p, 600);
  let m = await modal(p);
  show('P6 dialog', { box: m.box, selects: m.selects, inputs: m.inputs, text: m.text.slice(0, 12), scrollW: m.scrollW });
  await p.locator('.agri-modal-card input[placeholder="qeyd (istəyə bağlı)"]').fill('səhər');
  await pause(p, 300);
  await farmSelect(p).selectOption(QAS);
  await pause(p, 500);
  m = await modal(p);
  show('P7 after QA-SEZON', { select: m.selects[0]?.label, inputs: m.inputs, text: m.text.slice(0, 14) });
  // pending day on QA-SEZON: date = 2 days ago
  await p.locator('.agri-modal-card input[type=date]').fill(ago(2));
  await pause(p, 500);
  m = await modal(p);
  show('P8 QA-SEZON pending day', { select: m.selects[0]?.label, text: m.text.slice(10, 26) });
  await farmSelect(p).selectOption('f1');
  await pause(p, 400);
  m = await modal(p);
  show('P8b Quba same day', { select: m.selects[0]?.label, text: m.text.slice(10, 26) });
  await p.locator('.agri-modal-card button', { hasText: /^Ləğv et$/ }).click();
  await pause(p);
  await p.locator('button', { hasText: /^Davamiyyət yaz$/ }).click();
  await pause(p, 500);
  m = await modal(p);
  show('P9 reopen', { select: m.selects[0]?.label, inputs: m.inputs });
  // save on QA-SEZON today
  await p.locator('.agri-modal-card input[type=date]').fill(iso(d0));
  await farmSelect(p).selectOption(QAS);
  await pause(p, 400);
  await p.locator('.agri-modal-card button', { hasText: /^Hamısını seç$/ }).click();
  await pause(p, 300);
  await p.locator('.agri-modal-card button', { hasText: /^Saxla$/ }).click();
  await pause(p, 600);
  show('P10 toast', await toasts(p));
  show('P10b dialog open?', Boolean(await modal(p)));
  await p.locator('input[type=month]').fill(iso(d0).slice(0, 7));
  await pause(p, 600);
  const after = await viewLines(p);
  const a2 = after.indexOf('Günlük davamiyyət — «bu gün gələnlər»');
  show('P11 tab after save', after.slice(a2, a2 + 60));
  await p.screenshot({ path: `scripts/parity/fw/gate-fw01b/proto-${String(width)}.png`, fullPage: true });
} finally {
  await browser.close();
}
