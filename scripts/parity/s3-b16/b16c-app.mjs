// S3 B16c own live run (docs/inventory/drafts/land-row-detail-b16c.md): the lower half of the app row card «Cərgə N»
// (MSW mock data): loss lines with «Yenidən əkin» / the void, a replant save and a void (mock memory only), the row
// share of materials with the return / «Yararsız» dialogs (opened, not saved), the info link, a view role.
// Usage: node scripts/parity/s3-b16/b16c-app.mjs [width]
import { writeFileSync } from 'node:fs';
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const log = [];
const say = (t, v) => log.push(`${t}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);

const lower = (p) =>
  p.evaluate(() => {
    const c = document.querySelector('[data-testid="row-card"]');
    if (!c) return null;
    const st = (el) => {
      const s = getComputedStyle(el);
      return `${s.fontSize}/${s.fontWeight} ${s.color}`;
    };
    const btn = (el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return `${el.innerText || el.getAttribute('aria-label')} ${st(el)} bg ${s.backgroundColor} border ${s.borderColor} pad ${s.padding} radius ${s.borderRadius} ${Math.round(r.width)}x${Math.round(r.height)} title=${el.title}`;
    };
    return {
      captions: [...c.querySelectorAll('p')].map((x) => `${x.innerText} ${st(x)} mb ${getComputedStyle(x).marginBottom}`),
      losses: [...c.querySelectorAll('[data-testid="row-loss"]')].map((x) => ({
        text: `${x.querySelector('span').innerText} ${st(x.querySelector('span'))}`,
        buttons: [...x.querySelectorAll('button')].map(btn),
      })),
      materials: [...c.querySelectorAll('[data-testid="row-material"]')].map((x) => ({
        text: x.innerText.replace(/\n/g, ' | '),
        qty: st(x.querySelector('.tnum')),
        buttons: [...x.querySelectorAll('button')].map(btn),
      })),
      empty: c.querySelector('[data-testid="row-materials-empty"]')?.innerText ?? null,
      info: (() => {
        const i = c.querySelector('[data-testid="row-materials-info"]');
        if (!i) return null;
        const a = i.querySelector('a');
        return `${i.innerText} ${st(i)} link ${a ? `${a.getAttribute('href')} ${st(a)}` : 'none'}`;
      })(),
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
    };
  });
const settle = async (p) => {
  await p.getByTestId('row-card').waitFor();
  await p.waitForTimeout(900);
};
const dialogText = (p) =>
  p.getByRole('dialog').evaluate((d) => d.innerText.replace(/\n+/g, ' | ').slice(0, 500));

try {
  const p = await openApp(browser, '/orchards/f1k1?row=61', width, 900);
  await settle(p);
  say('f1k1 row 61', await lower(p));
  await p.getByTestId('row-card').getByRole('button', { name: 'Yenidən əkin' }).click();
  await p.getByRole('dialog').waitFor();
  await p.waitForTimeout(700);
  say('replant dialog', await dialogText(p));
  await p.getByRole('dialog').getByRole('button', { name: 'Əkildi qeyd et' }).click();
  await p.getByRole('dialog').waitFor({ state: 'detached' });
  await p.waitForTimeout(1200);
  say('after replant', await lower(p));

  await p.goto(p.url().replace('row=61', 'row=10'));
  await settle(p);
  say('f1k1 row 10', await lower(p));
  await p.getByTestId('row-card').getByRole('button', { name: 'Yenidən əkin' }).click();
  await p.getByRole('dialog').waitFor();
  await p.waitForTimeout(900);
  say('blocked dialog', await dialogText(p));
  await p.getByRole('dialog').getByRole('button', { name: 'İmtina' }).click();

  await p.goto(p.url().replace('row=10', 'row=1'));
  await settle(p);
  say('f1k1 row 1 materials', await lower(p));
  await p.getByTestId('row-material').nth(1).getByRole('button', { name: 'Anbara qaytar' }).click();
  await p.getByRole('dialog').waitFor();
  say('return dialog', await dialogText(p));
  say('return qty', await p.getByRole('dialog').getByRole('textbox').inputValue());
  await p.getByRole('dialog').getByRole('button', { name: 'İmtina' }).click();
  await p.getByRole('dialog').waitFor({ state: 'detached' });
  await p.getByTestId('row-material').first().getByRole('button', { name: 'Yararsız' }).click();
  await p.getByRole('dialog').waitFor();
  say('unusable dialog', await dialogText(p));
  await p.getByRole('dialog').getByRole('button', { name: 'İmtina' }).click();
  await p.getByRole('dialog').waitFor({ state: 'detached' });
  await p.getByRole('link', { name: 'Sahə işləri jurnalındadır' }).click();
  await p.waitForURL(/field-work/);
  say('link url', p.url());

  await p.goto(p.url().replace(/\/field-work.*/, '/orchards/f1k2?row=3'));
  await settle(p);
  say('f1k2 row 3', await lower(p));

  const s = await openApp(browser, '/orchards/f4k1?row=14', width, 900, 'sezon@shoomla.az');
  await settle(s);
  say('sezon f4k1 row 14', await lower(s));
  await s.getByTestId('row-card').getByRole('button', { name: /Yanlış yazılmış/ }).click();
  await s.getByRole('dialog').waitFor();
  say('void dialog', await dialogText(s));
  await s.getByRole('dialog').getByRole('textbox').fill('say səhv yazılıb');
  await s.getByRole('dialog').getByRole('button', { name: 'Ləğv et' }).click();
  await s.getByRole('dialog').waitFor({ state: 'detached' });
  await s.waitForTimeout(1200);
  say('after void', await lower(s));

  const v = await openApp(browser, '/orchards/f1k1?row=61', width, 900, 'baxis@shoomla.az');
  await settle(v);
  say('viewer f1k1 row 61', await lower(v));
} catch (error) {
  say('ERROR', String(error).slice(0, 400));
} finally {
  await browser.close();
  const out = new URL(`./out/b16c-app-${width}.txt`, import.meta.url);
  writeFileSync(out, `${log.join('\n')}\n`);
  console.log(log.join('\n'));
}
