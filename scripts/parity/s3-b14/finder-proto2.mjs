// S3 B14 sort finder, prototype extras at one width: archived hit, «Bütün bağlar» hit click, keyboard, terminology,
// a view-only role. Throwaway contexts; the terminology write only lands in the throwaway localStorage.
// Usage: SHOOMLA_OWNER_DATA=<file> node finder-proto2.mjs [width]
import { readFileSync } from 'node:fs';
import { chromium, protoNav } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';
import { PROTO_URL } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));

async function protoAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((seed) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
  const p = await context.newPage();
  await p.goto(PROTO_URL);
  if (email) { await p.locator('input').first().fill(email); await p.locator('input[type=password]').fill('demo1234'); }
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  await protoNav(p, width, 'Bağlar & Torpaq');
  return p;
}
const farm = async (p, name) => {
  await p.locator('header button').nth(1).click();
  await p.waitForTimeout(400);
  await p.locator('header .agri-row').getByText(name, { exact: true }).first().click();
  await p.waitForTimeout(900);
};
const lines = async (p, n = 30) => (await p.evaluate(() => document.querySelector('main').innerText)).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, n).join(' / ');
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('span')].filter((s) => s.style.wordBreak === 'break-word').map((s) => s.innerText));
const chip = (p, name) => p.locator('main button').filter({ hasText: new RegExp(`^${name}$`) }).first();
const openFinder = (p) => p.locator('main button').filter({ hasText: /^Filtr/ }).first().click();
const hitTexts = (p) => p.evaluate(() => {
  const t = [...document.querySelectorAll('main span')].find((e) => e.offsetParent && e.innerText.trim() === 'Sort tapıcı');
  const box = t?.parentElement.parentElement;
  const hb = box?.children[2];
  return hb ? [...hb.children].map((h) => `${h.innerText.trim().replace(/\n/g, ' | ')} tabIndex=${h.tabIndex} role=${h.getAttribute('role')}`) : [];
});

try {
  // 1. Archived kvartal hit (QA-SEZON «Albalı bağı · 1-ci kvartal» is archived in the owner data).
  let p = await protoAs('');
  await farm(p, 'QA-SEZON');
  await openFinder(p); await p.waitForTimeout(400);
  await chip(p, 'QA-S Şpanka').click(); await p.waitForTimeout(400);
  show('1 QA-SEZON Şpanka hits', await hitTexts(p));
  show('1 ledger has Albalı 1-ci kvartal?', await p.evaluate(() => /Albalı/.test(document.querySelector('main').innerText)));
  await p.locator('main').getByText('Albalı bağı · 1-ci kvartal', { exact: true }).first().click(); await p.waitForTimeout(800);
  show('1 after archived hit click', await lines(p, 24));
  // 2. «Bütün bağlar»: a hit of another orchard opens its detail.
  await farm(p, 'Bütün bağlar');
  await chip(p, 'QA-S Şpanka').click(); await p.waitForTimeout(300);
  await chip(p, 'QA-S Regina').click(); await p.waitForTimeout(400);
  show('2 all Regina hits', await hitTexts(p));
  await p.locator('main').getByText('Gilas bağı · 1-ci kvartal', { exact: true }).first().click(); await p.waitForTimeout(900);
  show('2 after hit click', await lines(p, 30));
  show('2 header farm', await p.locator('header button').nth(1).innerText());
  // 3. Keyboard: Tab to a chip, Enter / Space.
  await p.locator('main button').filter({ hasText: /^Təmizlə ×$/ }).click(); await p.waitForTimeout(400);
  show('3 after Təmizlə: panel?', await p.evaluate(() => /Sort tapıcı/.test(document.querySelector('main').innerText)));
  show('3 after Təmizlə: button', await p.locator('main button').filter({ hasText: /^Filtr/ }).first().innerText());
  await openFinder(p); await p.waitForTimeout(400);
  await chip(p, 'Fuji').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  show('3 Enter on chip: button', await p.locator('main button').filter({ hasText: /^Filtr/ }).first().innerText());
  show('3 hit focusable?', await hitTexts(p));
  await p.keyboard.press('Tab'); await p.waitForTimeout(200);
  show('3 Tab after chip focuses', await p.evaluate(() => document.activeElement?.innerText?.trim().slice(0, 40)));
  // Hover on a hit and on a chip.
  const h = p.locator('main').getByText('Alma bağı · 1-ci kvartal', { exact: true }).first();
  await h.hover(); await p.waitForTimeout(250);
  show('3 hit hover bg', await h.evaluate((e) => getComputedStyle(e.parentElement).backgroundColor));
  await chip(p, 'Rozblov').hover(); await p.waitForTimeout(250);
  show('3 chip hover bg', await chip(p, 'Rozblov').evaluate((e) => `${getComputedStyle(e).backgroundColor} ${getComputedStyle(e).filter} ${getComputedStyle(e).opacity}`));
  await p.context().close();

  // 4. Terminology «Parsel» + «Blok»: hit labels.
  p = await protoAs('');
  await p.locator('main button', { hasText: /^Kvartal$/ }).first().click(); await p.waitForTimeout(400);
  await openFinder(p); await p.waitForTimeout(300);
  await chip(p, 'Fuji').click(); await p.waitForTimeout(400);
  show('4 Parsel hits', await hitTexts(p));
  show('4 Parsel subtitle', await lines(p, 4));
  await p.context().close();

  // 5. A view-only role (scope QA-SEZON).
  p = await protoAs('qa-baxis@qa.az');
  show('5 baxis top', await lines(p, 8));
  await openFinder(p); await p.waitForTimeout(400);
  const first = p.locator('main button').filter({ hasText: /^Golden$/ }).first();
  await first.click(); await p.waitForTimeout(400);
  show('5 baxis button', await p.locator('main button').filter({ hasText: /^Filtr/ }).first().innerText());
  show('5 baxis hits', await hitTexts(p));
  show('5 baxis toasts', await toasts(p));
  await p.context().close();

  // 6. Aqronom (module view, no rollup in the app) and Operator (no module).
  for (const email of ['qa-aqronom@qa.az', 'qa-operator@qa.az']) {
    try {
      p = await protoAs(email);
      show(`6 ${email} filtr`, await p.locator('main button').filter({ hasText: /^Filtr/ }).count());
    } catch (e) { show(`6 ${email} ERR`, e.message.slice(0, 120)); }
    await p.context().close();
  }
} finally {
  await browser.close();
}
