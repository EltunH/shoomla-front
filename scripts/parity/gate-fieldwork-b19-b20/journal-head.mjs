// Group gate B19 + B20: the journal table header texts and the land list texts under an orchard («Parsel» term).
// Usage: node scripts/parity/gate-fieldwork-b19-b20/journal-head.mjs <email> <farm label>
import { chromium } from '@playwright/test';
import { openApp } from '../proto.mjs';
const [email, farm] = process.argv.slice(2);
const browser = await chromium.launch();
const p = await openApp(browser, '/field-work', 1280, 900, email);
await p.locator('header button').filter({ hasText: /Bağı|Bağ\b|Bütün bağlar/ }).first().click();
await p.waitForTimeout(400);
await p.getByText(farm, { exact: true }).last().click();
await p.waitForTimeout(1200);
await p.goto('http://localhost:5173/field-work');
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);
console.log('journal th:', JSON.stringify(await p.locator('th').allInnerTexts()));
console.log('filters:', JSON.stringify(await p.locator('main select, main input').evaluateAll((e) => e.map((x) => x.getAttribute('aria-label') || x.placeholder || x.options?.[0]?.text))));
await browser.close();
