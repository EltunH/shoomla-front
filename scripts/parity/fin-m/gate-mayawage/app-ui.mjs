// Gate finance-maya-wage-records, live through the app UI: complete Sİ-015 (piece pay, Budama, Alma Kvartal 1) in crew
// mode as scripts/parity/a3-fw/gate-piece/fin.mjs does, read its finance doc from the detail, then open Maliyyə › Maya
// by client navigation (the in-page MSW db stays) and print the Xərc-izahat count and the row of that doc, plus the
// fruit card and kvartal table text before and after.
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-mayawage/app-ui.mjs
import { chromium } from '@playwright/test';

const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await p.goto('http://localhost:5173/finance?tab=cost-price');
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(2000);
  const summary = () =>
    p.evaluate(() => {
      const c = [...document.querySelectorAll('section')].find((e) => /Xərc-izahat — qeyd-qeyd/.test(e.innerText));
      return c?.innerText.split('\n').find((t) => /qeyd · .* bölgü sətri/.test(t)) ?? null;
    });
  const fruit = () =>
    p.evaluate(() => {
      const c = [...document.querySelectorAll('section')].find((e) => /Bağ üzrə meyvə mayası/.test(e.innerText));
      return c ? c.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 24) : null;
    });
  show('U0 explain before', await summary());
  show('U0 fruit before', await fruit());
  await p.locator('a[href="/field-work"]').first().click();
  await p.waitForTimeout(1500);
  const clear = p.getByRole('button', { name: 'Təmizlə', exact: true });
  if (await clear.count()) await clear.first().click();
  await p.waitForTimeout(500);
  await p.locator('tr', { hasText: 'Sİ-015' }).first().getByRole('button', { name: 'Tamamla' }).click();
  await p.waitForTimeout(900);
  const d = p.getByRole('dialog').last();
  await d.getByPlaceholder('məs. 250').fill('3');
  await d.locator('#work-complete-piece-rows').fill('1-3');
  await p.waitForTimeout(400);
  const why = d.getByPlaceholder(/^Səbəb \* — məs\. yağış/);
  if (await why.count()) await why.fill('Gate yoxlaması');
  const persons = d.getByPlaceholder('işçi axtar…');
  for (let i = 0; i < (await persons.count()); i++) {
    await persons.nth(i).click();
    await p.waitForTimeout(300);
    await p.getByRole('option').first().click();
    await p.waitForTimeout(300);
  }
  await d.getByRole('button', { name: 'İşi tamamla' }).click();
  await p.waitForTimeout(1500);
  show('U1 dialog still open', await p.getByRole('dialog').count());
  const row = (await p.locator('tr', { hasText: 'Sİ-015' }).first().innerText()).replace(/\s+/g, ' ');
  show('U1 journal row', row.slice(0, 200));
  await p.locator('a[href="/finance"]').first().click();
  await p.waitForTimeout(1200);
  await p.getByRole('tab', { name: 'Maya', exact: true }).or(p.getByRole('link', { name: 'Maya', exact: true })).or(p.getByRole('button', { name: 'Maya', exact: true })).first().click();
  await p.waitForTimeout(2500);
  show('U2 explain after', await summary());
  show('U2 fruit after', await fruit());
  show('U2 wage rows', await p.evaluate(() => [...document.querySelectorAll('section button[title]')].filter((b) => /^Ətraflı bax — ümumi|^Bölgünü aç/.test(b.title) && /avto/.test(b.innerText)).map((b) => b.innerText.replace(/\n/g, ' | ')).slice(0, 3)));
} finally {
  await browser.close();
}
