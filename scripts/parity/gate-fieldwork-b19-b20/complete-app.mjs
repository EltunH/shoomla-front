// Group gate B19 + B20: a live completion in the app (MSW memory only, gone on reload) below the norm, then the detail
// «KİM» cells (Tamamlayan = the session user, the new wage record) and the norm block (B19a S-1 handler, B19b B-18).
// Usage: node scripts/parity/gate-fieldwork-b19-b20/complete-app.mjs <email> <Sİ-n> <fact>
import { chromium } from '@playwright/test';
import { openApp } from '../proto.mjs';

const [email, doc, fact] = process.argv.slice(2);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const p = await openApp(browser, '/field-work', 1280, 900, email);
await p.goto('http://localhost:5173/field-work');
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);
const clear = p.getByRole('button', { name: 'Təmizlə' });
if (await clear.count()) { await clear.first().click(); await p.waitForTimeout(1000); }
const open = p.getByRole('button', { name: `${doc} — ətraflı bax`, exact: true });
const row = p.locator('tr', { has: open }).first();
await row.getByRole('button', { name: 'Tamamla' }).click();
await p.waitForTimeout(800);
const dlg = p.locator('[role="dialog"]').last();
await dlg.getByLabel(/Axşam: faktiki kəmiyyət/).fill(fact);
await p.waitForTimeout(1500);
show('complete dialog text', (await dlg.innerText()).split('\n').filter((l) => /norma|Norma|Məhsuldarlıq/.test(l)));
const reason = dlg.getByPlaceholder(/yağış yağdı/);
if (await reason.count()) await reason.first().fill('Gate test səbəbi');
await dlg.getByRole('button', { name: 'İşi tamamla' }).click();
await p.waitForTimeout(2000);
show('dialogs left', await p.locator('[role="dialog"]').count());
const chips = await row.locator('span[title]').evaluateAll((s) => s.map((x) => `${x.innerText.trim()} :: ${x.title}`));
show('chips', chips);
await open.first().click();
await p.waitForTimeout(800);
const text = await p.locator('[role="dialog"]').last().innerText();
show('detail', text.split('\n').filter(Boolean));
await browser.close();
