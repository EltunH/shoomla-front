// F-B12-1 prototype facts for the empty-orchard card (owner data, «Test»): card geometry and leaves at the given width,
// whether a ledger header row shows under it, the card texts after the TERMİNOLOGİYA toggles (Kvartal -> Parsel,
// Seksiya -> Blok; writes only this throw-away context's localStorage), and per role (test@ Mühasib «Bütün bağlar»):
// does the card show its button, and does the button open the kvartal wizard. Read-only against the owner's file.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b12/empty-proto.mjs [width]
import { readFileSync } from 'node:fs';
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';
import { PROTO_URL } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const seed = Object.fromEntries(
  Object.entries(data)
    .filter(([k]) => k !== '_export')
    .map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]),
);
const browser = await chromium.launch();

const pickTest = async (p) => {
  await p.locator('header button').nth(1).click();
  await p.waitForTimeout(400);
  await p.locator('header .agri-row').getByText('Test', { exact: true }).first().click();
  await p.waitForTimeout(900);
};
const card = (p) =>
  p.evaluate(() => {
    const title = [...document.querySelectorAll('main *')].find(
      (e) => e.children.length === 0 && /^Bu bağda hələ /.test(e.textContent.trim()),
    );
    if (!title) return null;
    let c = title.parentElement;
    while (c && getComputedStyle(c).borderTopWidth === '0px') c = c.parentElement;
    const cr = c.getBoundingClientRect();
    const leaves = [...c.querySelectorAll('div,span,button')]
      .filter((e) => e.offsetParent)
      .map((e) => {
        const r = e.getBoundingClientRect();
        const s = getComputedStyle(e);
        return {
          tag: e.tagName,
          t: e.innerText.trim().slice(0, 140),
          x: Math.round(r.x - cr.x),
          y: Math.round(r.y - cr.y),
          w: Math.round(r.width * 100) / 100,
          h: Math.round(r.height * 100) / 100,
          f: `${s.fontSize}/${s.fontWeight} lh:${s.lineHeight}`,
          pad: s.padding,
          rad: s.borderRadius,
          mt: s.marginTop,
          bg: s.backgroundColor,
        };
      });
    const below = [...document.querySelectorAll('main *')]
      .filter((e) => e.offsetParent && e.getBoundingClientRect().y > cr.bottom && e.children.length === 0)
      .map((e) => e.textContent.trim())
      .filter(Boolean);
    return { card: { x: Math.round(cr.x), y: Math.round(cr.y), w: cr.width, h: cr.height }, leaves, below };
  });

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Bağlar & Torpaq');
  await pickTest(p);
  show('owner card', await card(p));
  const t2 = p.locator('button[title="Bölgənizdə fərqli deyilirsə — dəyişin"]');
  if (await t2.count()) {
    await t2.nth(0).click();
    await p.waitForTimeout(700);
    await t2.nth(1).click();
    await p.waitForTimeout(900);
    show('after toggles labels', await t2.allInnerTexts());
    const c = await card(p);
    show('after toggles texts', c && c.leaves.map((l) => l.t).filter(Boolean));
  } else show('toggles', 'not visible');
  await p.context().close();

  for (const email of ['test@agroshefa.az']) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    await ctx.addInitScript((s) => {
      if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
      sessionStorage.setItem('__seeded', '1');
    }, seed);
    const q = await ctx.newPage();
    await q.goto(PROTO_URL);
    await q.locator('input').first().fill(email);
    await q.locator('input[type=password]').fill('demo1234');
    await q.getByRole('button', { name: 'Daxil ol' }).click();
    await q.waitForTimeout(1500);
    await protoNav(q, width, 'Bağlar & Torpaq');
    await pickTest(q);
    const c = await card(q);
    show(`${email} card texts`, c && c.leaves.map((l) => l.t).filter(Boolean));
    const btn = q.locator('main button', { hasText: /İlk .* yarat/ });
    show(`${email} button count`, await btn.count());
    if (await btn.count()) {
      await btn.first().click();
      await q.waitForTimeout(800);
      show(
        `${email} after click`,
        await q.evaluate(() =>
          [...document.querySelectorAll('div')]
            .filter((d) => d.offsetParent && /Addım|Yeni kvartal|addım/.test(d.innerText) && d.children.length < 6)
            .map((d) => d.innerText.trim().slice(0, 120))
            .slice(0, 4),
        ),
      );
      show(
        `${email} toasts`,
        await q.evaluate(() =>
          [...document.querySelectorAll('span')]
            .filter((s) => s.style.wordBreak === 'break-word')
            .map((s) => s.innerText),
        ),
      );
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
