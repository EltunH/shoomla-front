// Group BF slice BF3 (Q631 a): a credit tara purchase without a supplier in the prototype, live. Writes one through
// Materiallar › Tara › «Qəbz» (Alış, money on, Nisyə, no supplier), then reads its Sərmayə row (status, party, «Ödə»),
// its detail («Ətraflı bax») and Kassa & Balanslar «Verəcəklər». Writes stay in the throw-away browser context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/bf/bf3-capex-noparty-proto.mjs
import { chromium, LOGINS, openAs, show, wait, step, dialog, toasts, mainLines } from '../s3-au/au-lib.mjs';

const browser = await chromium.launch();
const fin = (p) => p.evaluate(() => {
  const d = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}');
  return (d.userFin || []).filter((r) => r && r.kind === 'sermaye' && !r.party && r.paid === false).map((r) => `${r.docNo}|${r.cat}|${r.amount}|${r.note}|due ${r.dueDate || ''}`);
});

try {
  const p = await openAs(browser, 1280, LOGINS.sahib);
  show('D party-less owed capex in the owner data', await fin(p));

  await step('W write a credit tara purchase without supplier', async () => {
    await p.locator('.agri-nav', { hasText: 'Materiallar' }).first().click(); await wait(p, 800);
    await p.locator('main button', { hasText: /^Tara$/ }).first().click(); await wait(p, 700);
    show('W head', await mainLines(p, 8));
    const open = p.locator('main button', { hasText: /^Yeni tara qəbzi$/ }).first();
    await open.click(); await wait(p, 700);
    // The modal comes after the journal filters in the DOM, and its selects carry the same options: take the last.
    await p.locator('select:has(option[value="alis"])').last().selectOption('alis'); await wait(p, 400);
    const typeSel = p.locator('select:has(option[value^="tt"])').last();
    const typeOpts = await typeSel.evaluate((s) => [...s.options].map((o) => `${o.value}=${o.text}`));
    show('W types', typeOpts);
    const firstType = typeOpts.find((o) => o.startsWith('tt'));
    if (firstType) await typeSel.selectOption(firstType.split('=')[0]);
    await p.locator('input[placeholder="ədəd"]').last().fill('3'); await wait(p, 300);
    const amount = p.locator('input[placeholder="cəm məbləğ ₼"]');
    if (await amount.count()) await amount.fill('45');
    await p.locator('button', { hasText: /^Nisyə \(veriləcək\)$/ }).click(); await wait(p, 300);
    const who = p.locator('input[placeholder="işçi axtar…"]').first();
    await who.click(); await wait(p, 300);
    await p.getByText('Elçin Şəfa', { exact: true }).last().click().catch(() => {}); await wait(p, 300);
    show('W form', await dialog(p));
    const save = p.locator('button', { hasText: /^Qəbzi yaz$/ });
    await save.click(); await wait(p, 900);
    show('W toasts', await toasts(p));
    show('W party-less owed capex now', await fin(p));
  });

  await step('S Sərmayə row', async () => {
    show('S toast / overlay before nav', { toasts: await toasts(p), dialog: Boolean(await dialog(p)) });
    await p.locator('.agri-nav', { hasText: 'Maliyyə' }).first().click({ timeout: 8000 }); await wait(p, 800);
    show('S finance head', await mainLines(p, 14));
    await p.locator('main').getByText('Daha çox ▾', { exact: true }).first().click({ timeout: 8000 }); await wait(p, 400);
    await p.getByText('Sərmayə', { exact: true }).last().click({ timeout: 8000 }); await wait(p, 900);
    const row = p.locator('main tr', { hasText: 'Tara alışı' }).first();
    show('S row', (await row.innerText()).split(/\t|\n/).map((t) => t.trim()).filter(Boolean));
    show('S row buttons', await row.locator('button').evaluateAll((bs) => bs.map((b) => `${b.innerText.trim()}|${b.title}`)));
    await row.locator('button[title="Ətraflı bax"]').click(); await wait(p, 700);
    show('S detail', await dialog(p));
    await p.keyboard.press('Escape'); await wait(p, 200);
    await p.locator('button:visible', { hasText: /^Bağla$/ }).last().click().catch(() => {}); await wait(p, 300);
  });

  await step('K Kassa & Balanslar Verəcəklər', async () => {
    await p.locator('main').getByText('Kassa', { exact: true }).first().click({ timeout: 8000 }); await wait(p, 900);
    const lines = await mainLines(p, 140);
    show('K lines with tara / veriləcək', lines.filter((l) => /Tara|tara|Verəcək|verəcək|—/.test(l)).slice(0, 25));
  });
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
