// BG4 gate, irrigation: type sizes of the head and of the rows / cards, to set against the prototype markup
// (P:2365 title 22/700, sub 13 #64748b; P:2376 due line 13/600; P:2404-2409 row 14/700, 13/600, 11.5; P:2465 journal
// 13/600, 11.5; P:2485 lake name 15/700; P:2489 «Həcm» 11px uppercase, value 16/700; P:2497 «Bu il suvarma» 12 / 14/700).
// Usage: node scripts/parity/gates/bg4/ir/gate-app-type.mjs [width] > .../out/gate-app-type-<width>.txt
import { chromium, openApp, APP_URL } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 700) => p.waitForTimeout(ms);
const typeOf = (p, texts) => p.evaluate((wanted) => wanted.map((w) => {
  const el = [...document.querySelectorAll('main *')].find((e) => e.childElementCount === 0 && e.textContent.trim().startsWith(w));
  if (!el) return [w, null];
  const s = getComputedStyle(el);
  return [w, s.fontSize, s.fontWeight, s.color, s.textTransform];
}), texts);
try {
  const p = await openApp(browser, '/', width, 900, 'sahib@shoomla.az');
  await p.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await p.getByRole('menuitemradio', { name: /^Quba Bağı/ }).click(); await wait(p);
  await p.goto(`${APP_URL}/irrigation`); await p.getByRole('tab', { name: 'Jurnal' }).waitFor(); await wait(p, 1200);
  show('head + qrafik', await typeOf(p, ['Suvarma & Göllər', 'Suvarma qrafiki, suvarma', '1 kvartal bu gün', 'Alma bağı · 1-ci kvartal', 'hər gün ·', '01.12.2026-dən', 'Gecikib:', 'Bu gün suvarma günü']));
  await p.getByRole('tab', { name: 'Jurnal' }).click(); await wait(p, 1200);
  show('jurnal', await typeOf(p, ['2026 il:', 'Alma bağı · 3-cü kvartal', '20.11.2026 · Suvarma', 'Göl №2', '2,5 saat']));
  await p.getByRole('tab', { name: 'Göllər' }).click(); await wait(p, 1200);
  show('goller', await typeOf(p, ['Göl №1', 'Həcm', '12 000 m³', '50 × 80', 'Mənbə', 'Kanal / çay', 'Suvarır', 'Bu il suvarma', '4 saat', 'Yayda quyudan']));
} finally {
  await browser.close();
}
