// S3 B1 styles on the prototype: «+ İlkin qalıq» button, modal parts (direction toggle, labels, inputs, error box,
// buttons), the list block and row, the cancel view, and the party balance in Alacaq before / after a save.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b1/styles.mjs [width]
import { chromium, openFin, show } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const p = await openFin(browser, width, { tab: 'Kassa', farm: 'Quba Bağı' });
const css = (loc, props) =>
  loc.first().evaluate((e, props) => {
    const c = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    const o = { text: e.innerText?.trim().slice(0, 60), w: Math.round(r.width), h: Math.round(r.height) };
    for (const k of props) o[k] = c[k];
    return o;
  }, props);
const BOX = ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopColor', 'borderTopWidth', 'borderRadius', 'padding', 'lineHeight', 'minHeight', 'marginTop', 'gap'];
const balanceOf = async (name) =>
  p.evaluate((name) => {
    const rows = [...document.querySelectorAll('main .agri-row')].filter((r) => r.innerText.includes(name));
    return rows.map((r) => r.innerText.replace(/\s+/g, ' ').slice(0, 120));
  }, name);

await p.locator('main').getByText('Alacaq — kənar', { exact: true }).first().click();
await p.waitForTimeout(500);
const btn = p.getByRole('button', { name: '+ İlkin qalıq' }).first();
show('S-1 button', await css(btn, BOX));
show('S-1 button parent', await btn.evaluate((b) => [...b.parentElement.children].map((c) => c.innerText.trim().slice(0, 40))));
show('S-0 Aaf before', await balanceOf('Aaf Meyvə MMC'));
await btn.click();
await p.waitForTimeout(400);
const root = p.locator('div', { hasText: /^İlkin borc qalığı/ }).last();
show('S-2 title', await css(p.getByText(/^İlkin borc qalığı — /).last(), BOX));
show('S-2 text', await css(p.getByText(/^Sistemdən əvvəlki borc\./).last(), BOX));
show('S-2 x', await css(p.locator('button', { hasText: /^×$/ }).last(), BOX));
show('S-3 label', await css(p.getByText('İstiqamət', { exact: true }).last(), BOX));
show('S-3 toggle on', await css(p.getByRole('button', { name: 'Bizə borcludur' }), BOX));
show('S-3 toggle off', await css(p.getByRole('button', { name: 'Biz borcluyuq' }), BOX));
show('S-3 toggle row', await css(p.getByRole('button', { name: 'Bizə borcludur' }).locator('..'), BOX));
show('S-4 select', await css(p.locator('select').last(), BOX));
show('S-4 amount', await css(p.locator('input[placeholder="məs. 1 250,50"]'), BOX));
show('S-5 error', await css(p.getByText('Tərəfi seçin', { exact: true }).last(), BOX));
show('S-6 close', await css(p.getByRole('button', { name: 'Bağla', exact: true }).last(), BOX));
show('S-6 save', await css(p.getByRole('button', { name: 'Yaz', exact: true }), BOX));
show('S-6 grid', await p.locator('input[placeholder="məs. 1 250,50"]').evaluate((i) => {
  const g = i.closest('div[style*="grid"]') ?? i.parentElement.parentElement;
  return { cols: getComputedStyle(g).gridTemplateColumns, gap: getComputedStyle(g).gap };
}));
await p.locator('select').last().selectOption({ label: 'Aaf Meyvə MMC' });
await p.locator('input[placeholder="məs. 1 250,50"]').fill('100');
await p.getByRole('button', { name: 'Yaz', exact: true }).click();
await p.waitForTimeout(500);
show('S-7 list head', await css(p.getByText('BU BAĞIN İLKİN QALIQLARI', { exact: true }), BOX));
show('S-7 list row', await css(p.getByText('Aaf Meyvə MMC', { exact: true }).last().locator('..').locator('..'), BOX));
show('S-7 row sub', await css(p.getByText(/^bizə borcludur · /).last(), BOX));
show('S-7 row amount', await css(p.getByText('100 ₼', { exact: true }).last(), BOX));
show('S-7 row cancel', await css(p.getByRole('button', { name: 'Ləğv', exact: true }).last(), BOX));
await p.getByRole('button', { name: 'Ləğv', exact: true }).last().click();
await p.waitForTimeout(300);
show('S-8 cancel title', await css(p.getByText(/^Ləğv: /).last(), BOX));
show('S-8 cancel warn', await css(p.getByText(/^Bu qalığa artıq ödəniş/).last(), BOX));
show('S-8 cancel buttons', [await css(p.getByRole('button', { name: 'Geri', exact: true }), BOX), await css(p.getByRole('button', { name: 'Ləğv et', exact: true }), BOX)]);
await p.getByRole('button', { name: 'Geri', exact: true }).click();
await p.waitForTimeout(200);
await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
await p.waitForTimeout(500);
show('S-9 Aaf after', await balanceOf('Aaf Meyvə MMC'));
show('S-9 total', await p.locator('main').getByText('Alacaq — kənar', { exact: true }).first().locator('..').innerText());
await browser.close();
