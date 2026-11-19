// Group RS pre-gate reader check, item RS4 (Tənzimləmələr; sahib@, Quba Bağı, one page). Before / after a save:
// - the level-1 term «Sahə» (owner Q128): every «kvartal» text left on Torpaq, Əkmələr, Sahə işləri, Materiallar,
//   Maliyyə › Məsrəf / Maya, İdarə paneli and the header (stored notes like «Avto — Sİ-001 …» are history);
// - tara days 30 → 1: the Materiallar › Tara warn marks (`text-warning`);
// - lot days 90 → 7: Maliyyə › Saxlama lotları › «Yeni lot» warn-day default.
// Usage: node scripts/parity/s3-rs/rsx-settings.mjs [width=1280] > <outside the repo>
import { chromium, closeAll, dlg, financeTab, lines, navTo, registryTab, show, start, toastAfter, clearToasts, wait } from './rsx-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const KV = /kvartal/i;
const browser = await chromium.launch();
const field = (p, label) => p.getByRole('textbox', { name: label, exact: true });

async function save(p, label, value) {
  await registryTab(p, width, 'config');
  await clearToasts(p);
  await field(p, label).fill(value); await field(p, label).blur();
  return toastAfter(p);
}
async function termPages(p, tag) {
  for (const href of ['/', '/orchards', '/plantings', '/field-work', '/materials']) {
    await navTo(p, width, href);
    show(`${tag} ${href}`, [...new Set(await lines(p, KV))].slice(0, 6));
  }
  for (const tab of ['Məsrəf', 'Maya dəyəri']) {
    await financeTab(p, width, tab).catch(() => show(`${tag} no tab ${tab}`, ''));
    show(`${tag} finance ${tab}`, [...new Set(await lines(p, KV))].slice(0, 6));
  }
  show(`${tag} header`, await p.locator('header').first().innerText().then((t) => t.split('\n').filter((x) => KV.test(x))));
}
async function taraWarn(p, tag) {
  await navTo(p, width, '/materials');
  await p.locator('main').getByRole('button', { name: /^Tara/ }).first().click(); await wait(p, 1200);
  show(`${tag} tara warn marks`, await p.locator('main .text-warning').evaluateAll((a) => a.map((e) => e.innerText.trim()).filter(Boolean).slice(0, 8)));
}
async function lotDefault(p, tag) {
  await financeTab(p, width, 'Saxlama lotları');
  await p.locator('main').getByRole('button', { name: 'Yeni lot', exact: true }).first().click(); await wait(p, 900);
  show(`${tag} lot form warn days`, await dlg(p).locator('input').evaluateAll((a) => a.map((i) => `${i.getAttribute('aria-label') ?? i.labels?.[0]?.innerText ?? i.name}=${i.value}`).filter((x) => /gün|xəbərdar/i.test(x))));
  await closeAll(p);
}

try {
  const p = await start(browser, '/registry/config', width);
  await termPages(p, 'T0');
  await taraWarn(p, 'A0');
  await lotDefault(p, 'L0');
  show('S term', await save(p, '2-ci səviyyənin adı', 'Sahə'));
  show('S tara', await save(p, 'Kənar tara xəbərdarlığı (gün)', '1'));
  show('S lot', await save(p, 'Saxlama lotu xəbərdarlığı (gün) — DEFAULT', '7'));
  await termPages(p, 'T1');
  await taraWarn(p, 'A1');
  await lotDefault(p, 'L1');
  show('alive', await p.evaluate(() => window.__alive === 1));
} finally {
  await browser.close();
}
