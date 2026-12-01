// Gate BG5 round 1, checker A: prototype side of LF5 / OA6 / BW8h1 (Materiallar & Anbar › Anbar) with the owner data.
// Search bar, chip, group heads while searching (typed without blur vs after change), zero rows (Test, Quba Ting),
// category cards, bulk-price dialog (box, meta, Escape / outside click), «Bütün bağlar» row buttons, roles.
// Read only (nothing saved). Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/gates/bg5/A/proto.mjs [width]
import { openAs, nav, farm, LOGINS } from '../../../s3-lf/lf-lib.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 400) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const search = (p) => p.locator('.agri-view input:visible').first();
const groups = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('.agri-view span')]
      .filter((s) => {
        const c = getComputedStyle(s);
        return s.offsetParent && /^\d+ qeyd$/.test(s.innerText.trim()) && c.fontSize === '13px' && c.fontWeight === '600';
      })
      .map((s) => {
        const card = s.parentElement.parentElement;
        const label = s.parentElement.querySelector('div > div')?.innerText.trim();
        const rows = [...card.querySelectorAll(':scope > div > .agri-row')].map((r) => r.innerText.replace(/\n+/g, ' | ').slice(0, 90));
        return `${label} ${s.innerText.trim()} [${rows.length}] ${rows.slice(0, 4).join(' ; ')}`;
      }),
  );
const bar = (p) =>
  p.evaluate(() => {
    const inp = [...document.querySelectorAll('.agri-view input')].find((i) => i.offsetParent);
    if (!inp) return null;
    const b = inp.parentElement;
    const r = b.getBoundingClientRect();
    const kids = [...b.children].filter((e) => e.offsetParent).map((e) => {
      const q = e.getBoundingClientRect();
      const c = getComputedStyle(e);
      return `${e.tagName}:${(e.innerText || e.placeholder || '').trim().slice(0, 40)}@${Math.round(q.x)},${Math.round(q.y)} ${Math.round(q.width)}x${Math.round(q.height)} bg ${c.backgroundColor} col ${c.color} fs ${c.fontSize}/${c.fontWeight} r ${c.borderRadius} p ${c.padding}`;
    });
    return { bar: `${Math.round(r.width)}x${Math.round(r.height)}`, kids, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
const lines = (p, n = 60) =>
  p.evaluate((n) => (document.querySelector('.agri-view') ?? document.body).innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, n), n);

const browser = await launch();
try {
  const p = await openAs(browser, width);
  await nav(p, width, 'Materiallar & Anbar');
  await step('P0', async () => {
    show('P0 bar', await bar(p));
    show('P0 groups', await groups(p));
    show('P0 cards', (await lines(p, 40)).slice(0, 40));
  });
  // The input writes on `change` (map §10): typed without blur, then after a blur.
  await step('P1 typed no blur', async () => {
    await search(p).click();
    await p.keyboard.type('parsinka');
    await wait(p, 500);
    show('P1 typed (no blur) bar', await bar(p));
    await search(p).blur();
    await wait(p, 500);
    show('P1 after blur bar', await bar(p));
    show('P1 after blur groups', await groups(p));
  });
  for (const q of ['parsinka', 'PARSİNKA', 'anbarı', 'zzz', '0,5', '7', '   ']) {
    await step(`P2 «${q}»`, async () => {
      await search(p).fill(q);
      await search(p).dispatchEvent('change');
      await search(p).blur();
      await wait(p, 500);
      const b = await bar(p);
      show(`P2 «${q}» chip`, b?.kids.filter((k) => /qeyd|Təmizlə/.test(k)));
      show(`P2 «${q}» groups`, await groups(p));
    });
  }
  await step('P3 clear', async () => {
    await search(p).fill('parsinka');
    await search(p).dispatchEvent('change');
    await search(p).blur();
    await wait(p, 400);
    await p.getByText('Təmizlə').first().click();
    await wait(p, 400);
    show('P3 after clear value', await search(p).inputValue());
    show('P3 after clear bar', (await bar(p))?.kids.length);
  });
  // Category card: «Gübrə-dərman» rows.
  await step('P4 category Gübrə-dərman', async () => {
    await p.locator('.agri-view div', { hasText: /^Gübrə-dərman/ }).last().click();
    await wait(p, 500);
    show('P4 Gübrə-dərman groups', await groups(p));
    await p.locator('.agri-view div', { hasText: /^Gübrə-dərman/ }).last().click();
    await wait(p, 400);
  });
  // Bulk price: box, meta, Escape, outside click.
  await step('P5 bulk', async () => {
    await p.getByText('Toplu qiymət ver', { exact: true }).click();
    await wait(p, 600);
    const card = p.locator('div', { hasText: /^Toplu qiymət — qiymətsiz qeydlər/ }).last();
    const info = await p.evaluate(() => {
      const t = [...document.querySelectorAll('div')].find((d) => d.innerText?.startsWith('Toplu qiymət — qiymətsiz qeydlər') && getComputedStyle(d).borderRadius === '16px');
      if (!t) return null;
      const r = t.getBoundingClientRect();
      return { box: `${Math.round(r.width)}x${Math.round(r.height)}`, text: t.innerText.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 16) };
    });
    show('P5 bulk dialog', info);
    void card;
    await p.keyboard.press('Escape');
    await wait(p, 400);
    show('P5 after Escape open', await p.getByText('Toplu qiymət — qiymətsiz qeydlər').count());
    await p.mouse.click(5, 5);
    await wait(p, 400);
    show('P5 after outside click open', await p.getByText('Toplu qiymət — qiymətsiz qeydlər').count());
    await p.getByRole('button', { name: 'Bağla', exact: true }).last().click();
    await wait(p, 400);
  });
  await step('P6 Test zero row', async () => {
    await farm(p, width, 'Test');
    await wait(p, 600);
    show('P6 Test groups', await groups(p));
  });
  await step('P7 Şamaxı', async () => {
    await farm(p, width, 'Şamaxı Bağı');
    show('P7 Şamaxı groups', await groups(p));
    show('P7 Şamaxı banner', (await lines(p, 60)).filter((t) => /qiymət/.test(t)));
  });
  await step('P8 all farms', async () => {
    await farm(p, width, 'Bütün bağlar');
    show('P8 all groups', await groups(p));
    show('P8 all buttons', await p.locator('.agri-view button').evaluateAll((a) => [...new Set(a.filter((b) => b.offsetParent).map((b) => b.innerText.trim()))].filter((t) => /Transfer|Sayım|Toplu|Alış|İmport|İxrac/.test(t))));
    show('P8 overflow', await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
  });
  await p.context().close();

  for (const email of [LOGINS.qaOperator, LOGINS.qaBaxis]) {
    await step(`R ${email}`, async () => {
      const r = await openAs(browser, width, email);
      await nav(r, width, 'Materiallar & Anbar');
      const l = (await r.locator('body').innerText()).split('\n').map((t) => t.trim());
      show(`R ${email} banner`, l.filter((t) => /yalnız baxış/.test(t)));
      show(`R ${email} placeholder`, await search(r).getAttribute('placeholder'));
      show(`R ${email} buttons`, await r.locator('button').evaluateAll((a) => [...new Set(a.filter((b) => b.offsetParent).map((b) => b.innerText.trim()))].filter((t) => /^(İmport|İxrac|Alış|Transfer|Sayım|Toplu qiymət ver)$/.test(t))));
      await r.locator('.agri-view div', { hasText: /^Gübrə-dərman/ }).last().click();
      await wait(r, 500);
      show(`R ${email} Gübrə-dərman groups`, await groups(r));
      await r.context().close();
    });
  }
} finally {
  await browser.close();
}
