// A3-rest FW-08: the daily attendance dialog save rules on the prototype or the app: grey-but-clickable «Saxla»,
// «Dəyişiklik yoxdur», the record / correction banners, the empty-day and saved toasts, the summary, outside the window.
// Map: wiki/prototype/Field Work Attendance Dialog Logic.md §1, §3, §6, §7.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-fw/att.mjs [proto|app] [width]
import { chromium } from '@playwright/test';
import { open, show } from '../a3-sz/gate-s1/lib.mjs';
import { protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();

const card = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.getClientRects().length > 0;
    const c = document.querySelector('[role="dialog"]') ?? [...document.querySelectorAll('.agri-modal-card')].filter(vis).at(-1);
    if (!c) return null;
    const save = [...c.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Saxla');
    const s = save ? getComputedStyle(save) : null;
    const lines = c.innerText.split('\n').map((t) => t.trim()).filter(Boolean);
    return {
      banner: lines.filter((l) => /Bu tarixin qeydi|DÜZƏLİŞ|pəncərəsindən kənardır|TƏSDİQİ GÖZLƏYİR/.test(l)),
      summary: lines.find((l) => /daimi işçi/.test(l)) ?? null,
      save: s ? `${s.backgroundColor} ${s.cursor}${save.disabled ? ' disabled' : ''}` : null,
    };
  });
const toasts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('li, div, span, p')]
      .filter((e) => e.getClientRects().length && !e.closest('[role="dialog"], .agri-modal-card') && /(Dəyişiklik yoxdur|Boş gün yazıldı|Davamiyyət yadda saxlandı|Davamiyyət yalnız)/.test(e.innerText) && ![...e.children].some((c) => /(Dəyişiklik yoxdur|Boş gün|Davamiyyət)/.test(c.innerText)))
      .map((e) => e.innerText.trim()),
  );
const saveBtn = (p) => p.getByRole('button', { name: /^Saxla$/ }).last();

try {
  const p = await open(browser, side, width, side === 'proto' ? { noNav: true } : {});
  if (side === 'proto') await protoNav(p, width, 'Sahə işləri');
  else await p.goto('http://localhost:5173/field-work');
  await p.waitForTimeout(900);
  await p.getByRole('button', { name: /Davamiyyət tabeli/ }).first().click();
  await p.waitForTimeout(600);
  await p.getByRole('button', { name: /Davamiyyət yaz/ }).first().click();
  await p.waitForTimeout(600);
  show('A1 open', await card(p));
  await saveBtn(p).click();
  await p.waitForTimeout(400);
  show('A2 untouched save: toasts', await toasts(p));
  await p.getByRole('button', { name: /^Hamısını seç$/ }).first().click();
  await p.waitForTimeout(200);
  show('A3 after select all', await card(p));
  await saveBtn(p).click();
  await p.waitForTimeout(600);
  show('A4 saved: toasts / open', [await toasts(p), Boolean(await card(p))]);
  await p.getByRole('button', { name: /Davamiyyət yaz/ }).first().click();
  await p.waitForTimeout(600);
  show('A5 reopen', await card(p));
  const note = p.getByPlaceholder('qeyd (istəyə bağlı)');
  await note.fill('yağış');
  await p.waitForTimeout(200);
  show('A6 note typed', await card(p));
  const date = p.locator('input[type="date"]').first();
  const d = new Date(Date.now() - 5 * 864e5);
  await date.fill(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
  await date.dispatchEvent('change');
  await p.waitForTimeout(300);
  show('A7 today-5', await card(p));
  await saveBtn(p).click();
  await p.waitForTimeout(400);
  show('A8 outside save: toasts', await toasts(p));
} finally {
  await browser.close();
}
