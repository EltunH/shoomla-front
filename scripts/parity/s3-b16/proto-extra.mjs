// S3 B16 / B17 inventory: prototype states the M5 scripts did not reach. Maps: wiki/prototype/Land Row Detail Logic.md,
// Land Kvartal Detail Logic.md, Land Tenure Archive Logic.md, Plantings Loss Replant Logic.md.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b16/proto-extra.mjs [width]
// Steps: X1 a view role (qa-baxis) on a kvartal and a row with a loss: which write controls show; X2 Sahib: the row-card
// chip «boş — əkmə qeyd et» (which rows and section the drawer gets), the row card place, the row list ring with the
// finder; X3 the archive dialog of a view role (what the prototype does on confirm).
import { readFileSync } from 'node:fs';
import { chromium, PROTO_URL } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));

async function protoAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((seed) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
  const p = await context.newPage();
  await p.goto(PROTO_URL);
  await p.waitForTimeout(2500);
  if (email) { await p.locator('input').first().fill(email); await p.locator('input[type=password]').fill('demo1234'); }
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  return p;
}
const toasts = (p) => p.evaluate(() => [...document.querySelectorAll('span')].filter((s) => s.style.wordBreak === 'break-word').map((s) => s.innerText));
const openKv = async (p, name, farm) => {
  await p.locator('header input').first().fill(name);
  await p.waitForTimeout(500);
  await p.locator('header .agri-row').filter({ hasText: name }).filter({ hasText: farm + ' · kvartal' }).first().click();
  await p.waitForTimeout(900);
};
const openRow = async (p, n) => {
  const h = await p.evaluateHandle((n) => [...document.querySelectorAll('main div')].find((d) => d.offsetParent && ((d.children[1] || {}).innerText || '') === 'Cərgə ' + n), n);
  await h.asElement().click();
  await p.waitForTimeout(500);
};
const rowCardBox = (p) => p.evaluate(() => {
  const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
  const head = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && /^Sort hər seksiya üzrə · material bütöv cərgəyə$/.test(d.innerText.trim()));
  const rows = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && /^Cərgələr → sort/.test(d.innerText.trim()) && getComputedStyle(d).borderTopLeftRadius === '14px');
  return { rowCard: head ? box(head.parentElement) : null, rowsCard: rows ? box(rows) : null };
});
const writeButtons = (p) => p.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.offsetParent).map((b) => (b.innerText.trim() || b.title).slice(0, 40)).filter((t) => /Əkmə qeyd et|Redaktə|^Sil$|Yenidən əkin|Yanlış yazılmış|Anbara qaytar|Yararsız|boşdur|boş — əkmə/.test(t)));

try {
  // X1 view role, QA-SEZON.
  const v = await protoAs('qa-baxis@qa.az');
  await v.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).click(); await v.waitForTimeout(800);
  await openKv(v, 'Armud bağı · 1-ci kvartal', 'QA-SEZON');
  show('X1 baxis kvartal write buttons', await writeButtons(v));
  await openRow(v, 5);
  show('X1 baxis row 5 write buttons', await writeButtons(v));
  const repl = v.locator('main button', { hasText: 'Yenidən əkin' });
  if (await repl.count()) {
    await repl.first().click(); await v.waitForTimeout(400);
    show('X1 baxis replant dialog', await v.evaluate(() => { const c = [...document.querySelectorAll('.agri-modal-card')].filter((e) => e.getBoundingClientRect().width > 0).at(-1); return c ? c.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 3) : null; }));
    await v.locator('.agri-modal-card button', { hasText: 'İmtina' }).first().click().catch(() => {}); await v.waitForTimeout(300);
  }
  await v.locator('main button', { hasText: /^Sil$/ }).first().click(); await v.waitForTimeout(400);
  const card = v.locator('.agri-modal-card').last();
  show('X3 baxis delete dialog', (await card.innerText()).split('\n').filter(Boolean).slice(0, 2));
  const ta = card.locator('textarea');
  if (await ta.count()) {
    await ta.fill('sınaq'); await card.locator('button', { hasText: 'Arxivə göndər' }).click(); await v.waitForTimeout(600);
    show('X3 baxis archive toasts', await toasts(v));
    show('X3 baxis after: still on detail', await v.evaluate(() => /Cərgələr → sort/.test(document.querySelector('main').innerText)));
  }
  await v.context().close();

  // X2 Sahib: row card chip, place, finder ring.
  const p = await protoAs('');
  await p.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).click(); await p.waitForTimeout(800);
  await openKv(p, 'Şaftalı bağı · 2-ci kvartal', 'Quba Bağı');
  await openRow(p, 1);
  show('X2 saft2 row 1 boxes', await rowCardBox(p));
  const chip = p.locator('main button', { hasText: /^boş — əkmə qeyd et$/ });
  show('X2 row chips', await chip.count());
  if (await chip.count()) {
    await chip.first().click(); await p.waitForTimeout(700);
    show('X2 row chip drawer', await p.evaluate(() => {
      const sel = [...document.querySelectorAll('select')].filter((s) => s.offsetParent).map((s) => s.options[s.selectedIndex]?.text);
      const nums = [...document.querySelectorAll('input')].filter((i) => i.offsetParent && /^\d*$/.test(i.value) && i.type !== 'date').map((i) => i.value);
      return { selects: sel, inputs: nums.slice(0, 6) };
    }));
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    const close = p.locator('button', { hasText: /^(İmtina|Bağla)$/ });
    if (await close.count()) await close.first().click().catch(() => {});
    await p.waitForTimeout(300);
  }
  // A section chip on the kvartal card for comparison.
  const kvChip = p.locator('main button', { hasText: /^3-cü seksiya boşdur — əkmə qeyd et$/ });
  if (await kvChip.count()) {
    await kvChip.first().click(); await p.waitForTimeout(700);
    show('X2 kvartal chip drawer', await p.evaluate(() => {
      const sel = [...document.querySelectorAll('select')].filter((s) => s.offsetParent).map((s) => s.options[s.selectedIndex]?.text);
      const nums = [...document.querySelectorAll('input')].filter((i) => i.offsetParent && /^\d*$/.test(i.value) && i.type !== 'date').map((i) => i.value);
      return { selects: sel, inputs: nums.slice(0, 6) };
    }));
  }
  await p.context().close();
} finally {
  await browser.close();
}
