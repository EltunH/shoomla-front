// Gate BF round 1, checker A: BF3 prototype side. Writes a credit tara purchase without a supplier (Alış, Nisyə, no
// supplier), then opens Kassa «Verəcək — kənar» and lists every row (looking for a «—» party row, P:8325), and the
// Sərmayə detail texts. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bf/A-bf3-proto.mjs
import { LOGINS, openAs, show, wait, step, dialog, toasts, mainLines } from '../../s3-au/au-lib.mjs';
import { launch } from '../bg5/lock.mjs';

const browser = await launch();
const verecek = async (p, tag) => {
  await p.locator('.agri-nav', { hasText: 'Maliyyə' }).first().click({ timeout: 8000 });
  await wait(p, 800);
  await p.locator('main').getByText('Kassa', { exact: true }).first().click({ timeout: 8000 });
  await wait(p, 900);
  const btn = p.locator('main button, main [role=button], main div', { hasText: /^Verəcək — kənar/ }).first();
  show(`${tag} verəcək button`, (await btn.innerText().catch(() => 'none')).replace(/\s+/g, ' '));
  await btn.click().catch(() => {});
  await wait(p, 800);
  const lines = await mainLines(p, 400);
  const at = lines.findIndex((l) => /son ödəniş/.test(l));
  show(`${tag} lines with son ödəniş`, lines.filter((l, i) => /son ödəniş/.test(l) || /son ödəniş/.test(lines[i + 1] ?? '')).slice(0, 40));
  show(`${tag} first block`, lines.slice(Math.max(0, at - 3), at + 40));
  const today = lines.findIndex((l) => /son ödəniş 02\.12\.2026/.test(l));
  show(`${tag} row of 02.12.2026`, today < 0 ? 'none' : lines.slice(today - 4, today + 4));
};
try {
  const p = await openAs(browser, 1280, LOGINS.sahib);
  await step('K0 before', () => verecek(p, 'K0'));
  await step('W write', async () => {
    await p.locator('.agri-nav', { hasText: 'Materiallar' }).first().click(); await wait(p, 800);
    await p.locator('main button', { hasText: /^Tara$/ }).first().click(); await wait(p, 700);
    await p.locator('main button', { hasText: /^Yeni tara qəbzi$/ }).first().click(); await wait(p, 700);
    await p.locator('select:has(option[value="alis"])').last().selectOption('alis'); await wait(p, 400);
    const typeSel = p.locator('select:has(option[value^="tt"])').last();
    const first = await typeSel.evaluate((s) => [...s.options].map((o) => o.value).find((v) => v.startsWith('tt')));
    await typeSel.selectOption(first);
    await p.locator('input[placeholder="ədəd"]').last().fill('3'); await wait(p, 300);
    await p.locator('button', { hasText: /^Nisyə \(veriləcək\)$/ }).click(); await wait(p, 300);
    const who = p.locator('input[placeholder="işçi axtar…"]').first();
    await who.click(); await wait(p, 300);
    await p.getByText('Elçin Şəfa', { exact: true }).last().click().catch(() => {}); await wait(p, 300);
    await p.locator('button', { hasText: /^Qəbzi yaz$/ }).click(); await wait(p, 900);
    show('W toasts', await toasts(p));
    await p.keyboard.press('Escape'); await wait(p, 300);
  });
  await step('K1 after', () => verecek(p, 'K1'));
  await step('D detail', async () => {
    await p.locator('main').getByText('Daha çox ▾', { exact: true }).first().click({ timeout: 8000 }); await wait(p, 400);
    await p.getByText('Sərmayə', { exact: true }).last().click({ timeout: 8000 }); await wait(p, 900);
    const row = p.locator('main tr', { hasText: 'Tara alışı' }).first();
    await row.locator('button[title="Ətraflı bax"]').click(); await wait(p, 700);
    show('D detail', await dialog(p));
  });
  await p.context().close();
} finally {
  await browser.close();
}
