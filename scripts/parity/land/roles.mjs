// M5 land: what each role sees and can do on «Bağlar & Torpaq» in the prototype (owner data QA users, scope QA-SEZON).
// Maps: wiki/prototype/Land Orchards Logic.md, Land Kvartal Detail Logic.md, Land Tenure Archive Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/land/roles.mjs proto [width]
import { readFileSync } from 'node:fs';
import { chromium, PROTO_URL } from '../proto.mjs';

const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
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
  return p;
}
const lines = (p) => p.evaluate(() => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean));
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('span')].filter((s) => s.style.wordBreak === 'break-word').map((s) => s.innerText));

for (const email of ['qa-aqronom@qa.az', 'qa-muhasib@qa.az', 'qa-baxis@qa.az', 'qa-operator@qa.az', '']) {
  const tag = email || 'sahib (default login)';
  try {
    const p = await protoAs(email);
    const navs = await p.locator('.agri-nav').allInnerTexts();
    show(`${tag} nav has land`, navs.some((n) => n.includes('Bağlar & Torpaq')));
    if (!navs.some((n) => n.includes('Bağlar & Torpaq'))) { await p.context().close(); continue; }
    await p.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).click(); await p.waitForTimeout(800);
    const l = await lines(p);
    show(`${tag} head`, l.slice(0, 12));
    show(`${tag} ro banner`, l.filter((t) => /yalnız baxışdır/.test(t)));
    await p.locator('header button').nth(1).click(); await p.waitForTimeout(300);
    show(`${tag} farm menu`, await p.evaluate(() => [...document.querySelectorAll('header .agri-row')].map((e) => e.innerText.replace(/\n/g, ' | '))));
    await p.keyboard.press('Escape'); await p.locator('header button').nth(1).click(); await p.waitForTimeout(300);
    // Terminology toggle (a write).
    await p.locator('main button', { hasText: /^Kvartal$/ }).first().click(); await p.waitForTimeout(400);
    show(`${tag} term toggle toasts`, await toasts(p));
    show(`${tag} term label after`, (await lines(p)).filter((t) => /^(Kvartal|Parsel)$/.test(t)).slice(0, 2));
    if (!email) {
      show(`${tag} texts after «Parsel»`, (await lines(p)).slice(0, 34));
      await p.locator('main button', { hasText: /^Seksiya$/ }).first().click(); await p.waitForTimeout(400);
      const card = await p.evaluateHandle(() => [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).cursor === 'pointer' && /^1-ci parsel/.test(d.innerText.trim())));
      if (card.asElement()) { await card.asElement().click(); await p.waitForTimeout(700); show(`${tag} detail after «Parsel» + «Blok»`, (await lines(p)).slice(0, 40)); }
      await p.context().close(); continue;
    }
    // Archive section.
    const arch = p.locator('main button', { hasText: /Arxiv kvartallar/ });
    if (await arch.count()) { await arch.click(); await p.waitForTimeout(300); show(`${tag} archive row`, (await lines(p)).filter((t) => /Geri qaytar|yalnız Sahib/.test(t))); }
    // Detail buttons, then «Sil» on a linked kvartal.
    const first = await p.evaluateHandle(() => [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).cursor === 'pointer' && /^\d+-(ci|cı|cu|cü) kvartal/.test(d.innerText.trim())));
    if (first.asElement()) {
      await first.asElement().click(); await p.waitForTimeout(700);
      show(`${tag} detail buttons`, await p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent && /^(Əkmə qeyd et|Redaktə|Sil)$/.test(b.innerText.trim())).map((b) => b.innerText.trim())));
      await p.locator('main button', { hasText: /^Sil$/ }).click(); await p.waitForTimeout(400);
      const ta = p.locator('.agri-modal-card textarea');
      if (await ta.count()) { await ta.fill('rol sınağı'); await p.locator('.agri-modal-card button', { hasText: 'Arxivə göndər' }).click(); }
      else await p.locator('.agri-modal-card button', { hasText: /^Sil$/ }).click();
      await p.waitForTimeout(500);
      show(`${tag} archive/delete toasts`, await toasts(p));
      show(`${tag} after: archive count`, (await lines(p)).filter((t) => /Arxiv kvartallar/.test(t)));
    }
    await p.context().close();
  } catch (e) { console.log('ERR', tag, e.message.slice(0, 300)); }
}
await browser.close();
