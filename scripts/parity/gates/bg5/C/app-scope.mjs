// Gate BG5 round 1, checker C: the Tara tab of the organisation users teskilat@ and bos@ (an Owner with «Bütün bağlar»)
// and sezon@ / sahib@ for comparison: every /v1/tara* request with its answer status, the journal block text, then the
// same in «Bütün bağlar» (write controls, the type toggle / pencil toast, counter).
// Usage: node scripts/parity/gates/bg5/C/app-scope.mjs [width] > <scratchpad>/app-scope-<width>.txt
import { open, pickFarm, show, toastAfter, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const clean = (t) => t.replace(/\s+/g, ' ').trim();
const sectionOf = (page, title) => page.locator('section', { has: page.getByRole('heading', { name: title }) });

const browser = await launch();
try {
  for (const email of ['teskilat', 'bos', 'sezon', 'sahib']) {
    const s = await open(browser, { email: `${email}@shoomla.az`, path: '/materials', width });
    const answers = [];
    s.page.on('response', (r) => {
      const u = new URL(r.url());
      if (/^\/v1\/tara/.test(u.pathname)) answers.push(`${r.status()} ${r.request().method()} ${u.pathname}${u.search}`);
    });
    try {
      await s.page.getByRole('button', { name: 'Tara', exact: true }).click();
      await wait(s.page, 3000);
      show(`${email} one farm answers`, answers.splice(0));
      show(`${email} one farm journal`, clean(await sectionOf(s.page, 'Qəbz jurnalı').innerText()).slice(0, 300));
      await pickFarm(s.page, 'Bütün bağlar');
      await wait(s.page, 2500);
      show(`${email} all answers`, answers.splice(0));
      const main = s.page.locator('main');
      show(`${email} all controls`, {
        newReceipt: await s.page.getByRole('button', { name: 'Yeni tara qəbzi' }).count(),
        count: await main.getByRole('button', { name: 'Sayım', exact: true }).count(),
        newType: await main.getByRole('button', { name: 'Tara növü', exact: true }).count(),
        pencils: await main.getByRole('button', { name: /^Redaktə/ }).count(),
        trash: await main.getByRole('button', { name: /^Sil \(/ }).count(),
        qaytar: await main.getByRole('button', { name: 'Qaytar' }).count(),
      });
      show(`${email} all types`, (await sectionOf(s.page, /^Tara növləri/).innerText()).split('\n').filter(Boolean).slice(0, 12));
      show(`${email} all journal`, clean(await sectionOf(s.page, 'Qəbz jurnalı').innerText()).slice(0, 300));
      const nt = main.getByRole('button', { name: 'Tara növü', exact: true });
      if (await nt.count()) {
        await nt.click();
        show(`${email} all «Tara növü» toast`, await toastAfter(s.page));
      }
    } catch (e) {
      show(`${email} FAILED`, String(e).split('\n')[0]);
    }
    await s.context.close();
  }
} finally {
  await browser.close();
}
