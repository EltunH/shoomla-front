// S3 IM1b / IM2: the BAZA state of the Registry import and the «baza» Mənbə of the export exist only before the party
// migration (P:9497, P:14295), so this run opens the prototype WITHOUT the owner data (its base demo) on purpose.
// Usage: node scripts/parity/s3-im/reg-baza-proto.mjs   (SHOOMLA_OWNER_DATA is ignored)
import { readFileSync } from 'node:fs';
import { chromium, PROTO_URL } from '../proto.mjs';

const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const p = await ctx.newPage();
try {
  await p.goto(PROTO_URL);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  show('mig flags', await p.evaluate(() => { try { const u = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}'); return { userPartyMig: u.userPartyMig ?? null, parties: (u.userRegParties || []).length }; } catch { return 'unreadable'; } }));
  await p.locator('.agri-nav', { hasText: 'Reyestr' }).click(); await p.waitForTimeout(800);
  show('head', await p.evaluate(() => document.querySelector('main').innerText.split('\n').slice(0, 4)));
  await p.locator('main button', { hasText: /^İmport$/ }).first().click(); await p.waitForTimeout(500);
  await p.locator('textarea').last().fill('Ad;Telefon\nBakı Marketləri ASC;050 123 45 67\naaf meyvə mmc;\nBaza Xaric Alıcı;');
  await p.waitForTimeout(400);
  show('preview', await p.evaluate(() => { const ov = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'fixed' && /0\.42\)/.test(getComputedStyle(d).backgroundColor)).at(-1); return ov ? ov.innerText.split('\n').filter((t) => /yeni ·|YENİ|BAZA|XƏTA|DƏYİŞ|Yaz —/.test(t) || /^\d+$/.test(t) === false && /Bakı|aaf|Baza/.test(t)) : null; }));
  const style = await p.evaluate(() => { const s = [...document.querySelectorAll('span')].find((e) => e.innerText === 'BAZA — keçilir'); return s ? `${getComputedStyle(s).backgroundColor}/${getComputedStyle(s).color}` : null; });
  show('BAZA badge', style);
  await p.locator('button', { hasText: /^Yaz — / }).last().click(); await p.waitForTimeout(600);
  show('after save', await p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).zIndex === '130').map((d) => d.innerText.trim()).join(' | ')));
  const dl = p.waitForEvent('download', { timeout: 5000 }).catch(() => null);
  await p.locator('main button', { hasText: /^İxrac$/ }).first().click();
  const d = await dl;
  if (d) show('export', { file: d.suggestedFilename(), lines: readFileSync(await d.path(), 'utf8').replace(/^﻿/, '').split('\r\n') });
} catch (e) {
  console.log('ERR', e.message.slice(0, 500));
}
await browser.close();
