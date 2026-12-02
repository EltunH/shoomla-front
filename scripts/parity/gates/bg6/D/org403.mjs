// Gate BG6 checker D: the organisation Owners bos@ (Test Bağı) and teskilat@ (Sezon Bağı) on their own farm in
// Maliyyə: every /v1 answer >= 400 with its full query, and what the «Yeni məsrəf» drawer shows (category / payer
// pickers). Usage: node …/D/org403.mjs <width> > <scratch>/D-org403-<width>.txt
import { launch } from '../lock.mjs';
import { closeAll, go, open, show, step, switcher, text, wait } from './dlib.mjs';

const width = Number(process.argv[2] ?? 1280);
const t0 = Date.now();
const browser = await launch();
try {
  for (const email of ['bos@shoomla.az', 'teskilat@shoomla.az', 'sahib@shoomla.az']) {
    await step(email, async () => {
      const bad = [];
      const { context, page: p } = await open(browser, {
        email,
        path: '/finance',
        width,
        init: () => {},
      });
      p.on('response', async (r) => {
        const u = new URL(r.url());
        if (u.pathname.startsWith('/v1/') && r.status() >= 400 && !u.pathname.includes('/auth/')) bad.push(`${r.status()} ${r.request().method()} ${u.pathname}${u.search}`);
      });
      show(`${email} farm`, (await switcher(p).innerText()).replace(/\s+/g, ' '));
      await go(p, '/finance?tab=opex');
      await p.reload();
      await p.waitForLoadState('networkidle');
      await wait(p, 1200);
      show(`${email} 4xx after reload on opex`, bad.splice(0));
      const primary = p.locator('main button').filter({ hasText: /^Yeni məsrəf$/ }).first();
      if (await primary.count()) {
        await primary.click();
        await wait(p, 1500);
        show(`${email} drawer`, await text(p, 'dialog', 700));
        show(`${email} drawer selects`, await p.evaluate(() => [...document.querySelectorAll('[role=dialog] select')].map((s) => `${s.getAttribute('aria-label') || s.id}: ${s.options.length} options`)));
        show(`${email} 4xx in drawer`, bad.splice(0));
        await closeAll(p);
      }
      await context.close();
    });
  }
} finally {
  await browser.close();
  show('script seconds', Math.round((Date.now() - t0) / 1000));
}
