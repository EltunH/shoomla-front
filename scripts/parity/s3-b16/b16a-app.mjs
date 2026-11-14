// S3 B16a own live run (docs/inventory/drafts/land-rows-list-b16a.md): the app rows card «Cərgələr → sort» (MSW mock
// data): lines, styles, the banner and the empty-section chips, a chip click into the drawer, a row pick, a view role.
// Read-only: never saves. Usage: node scripts/parity/s3-b16/b16a-app.mjs [width]
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const box = (r) => `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
const log = [];
const say = (t, v) => log.push(`${t}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);

const rowsCard = (p) =>
  p.evaluate(() => {
    const lines = [...document.querySelectorAll('[data-testid="row-line"]')];
    const list = lines[0]?.closest('ul')?.parentElement;
    const r = list?.getBoundingClientRect();
    const pick = (n) => {
      const el = lines.find((l) => l.dataset.row === String(n));
      if (!el) return null;
      const cs = getComputedStyle(el);
      const dot = getComputedStyle(el.querySelector('[data-dot]'));
      const parts = [...el.querySelectorAll('[data-part]')].map((x) => {
        const s = getComputedStyle(x);
        return `${x.innerText} (${s.fontSize}/${s.fontWeight} ${s.color}${s.fontStyle === 'italic' ? ' italic' : ''})`;
      });
      return `${parts.join(' | ')} · pad ${cs.padding} bg ${cs.backgroundColor} dot ${dot.backgroundColor} ${dot.boxShadow}`;
    };
    const cards = [...document.querySelectorAll('main h2')].map((h) => {
      const b = h.closest('[class*="rounded"]')?.getBoundingClientRect();
      return `${h.innerText} ${b ? `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}` : ''}`;
    });
    return {
      count: lines.length,
      list: r ? `${Math.round(r.width)}x${Math.round(r.height)} scroll ${list.scrollHeight}` : null,
      cards,
      r1: pick(1),
      r10: pick(10),
      r13: pick(13),
      r17: pick(17),
      r62: pick(62),
    };
  });

const prompts = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main *')]
      .filter((el) => /boşdur|cərgə sortsuz/.test(el.textContent ?? '') && el.children.length <= 2 && /^(BUTTON|SPAN)$/.test(el.tagName))
      .map((el) => {
        const s = getComputedStyle(el);
        return `${el.tagName} «${el.innerText}» ${s.fontSize}/${s.fontWeight} ${s.color} bg ${s.backgroundColor} ${s.boxShadow} pad ${s.padding}`;
      }),
  );

try {
  const p = await openApp(browser, '/orchards/f1k1', width, 900);
  await p.getByTestId('row-line').first().waitFor();
  say('f1k1', await rowsCard(p));
  await p.locator('[data-testid="row-line"][data-row="3"]').click();
  say('pick row 3 url', p.url());
  await p.waitForTimeout(400);
  say('row 3', await p.locator('[data-row="3"]').evaluate((el) => `${el.getAttribute('aria-current')} | ${el.className} | ${getComputedStyle(el).backgroundColor}`));
  await p.goBack();
  say('back url', p.url());

  const s = await openApp(browser, '/orchards/f4k1', width, 900, 'sezon@shoomla.az');
  await s.getByTestId('row-line').first().waitFor();
  say('f4k1', await rowsCard(s));
  say('f4k1 prompts', await prompts(s));
  await s.goto(s.url().replace('f4k1', 'f4k3'));
  await s.getByTestId('row-line').first().waitFor();
  say('f4k3 prompts', await prompts(s));
  await s.getByRole('button', { name: /2-ci seksiya boşdur/ }).click();
  const drawer = s.getByRole('dialog');
  await drawer.waitFor();
  await s.waitForTimeout(500);
  say(
    'chip drawer',
    await drawer.evaluate((d) =>
      [...d.querySelectorAll('select, input')]
        .filter((x) => x.offsetParent)
        .slice(0, 8)
        .map((x) => `${x.getAttribute('aria-label') ?? x.id}=${x.tagName === 'SELECT' ? x.selectedOptions[0]?.text : x.value}`),
    ),
  );

  const v = await openApp(browser, '/orchards/f4k3', width, 900, 'sezonbaxis@shoomla.az');
  await v.getByTestId('row-line').first().waitFor();
  say('viewer prompts', await prompts(v));
  say('viewer buttons «Əkmə qeyd et»', await v.getByRole('button', { name: 'Əkmə qeyd et' }).count());
} finally {
  await browser.close();
}
console.log(`width ${width}\n${log.join('\n')}`);
