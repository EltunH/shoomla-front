// Gate BG6 checker C: BW8j9 rows the finance drawer shares (J9-2, J9-5, J9-8 .. J9-12) and the Ziyan journal's date
// range edges in its file (P:13752-13755: a reversed range is ignored). One page keeps the mock (sahib@, then the Sahib
// turns «Pul məbləğlərini görür» off for Mühasib on Quba; muhasib@; operator@).
// Usage: node scripts/parity/gates/bg6/C/C-app-j9.mjs [width] > <scratch>/C-app-j9-<width>.txt
import { readFileSync } from 'node:fs';
import { go, open, pickFarm, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { setRole, signOutIn } from '../../bg1b/r2/lib.mjs';
import { directFile, download, drawer, hint, openExport, options, step, typeSel, width } from './c-lib.mjs';

const browser = await launch();
const exportReqs = (log) => log.reqs.splice(0).filter((r) => /export/.test(r));
const close = async (p) => { if (await drawer(p).isVisible()) await drawer(p).getByRole('button', { name: 'Ləğv et', exact: true }).click(); await wait(p, 300); };
try {
  const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=write-offs', width });
  await step('ziyan range', async () => {
    for (const [tag, from, to] of [['empty', '', ''], ['from>to', '2026-07-22', '2026-04-20'], ['same day', '2026-07-22', '2026-07-22'], ['from only', '2026-05-01', '']]) {
      await p.getByLabel('Başlanğıc tarix').fill(from);
      await p.getByLabel('Son tarix').fill(to);
      await wait(p, 1200);
      const rangeBad = await p.getByText('Aralıq tərsdir', { exact: true }).count().catch(() => 0);
      log.reqs.length = 0;
      await openExport(p);
      const h = await hint(p);
      const f = await download(p, `j9${width}-ziyan-${tag.replace(/\W+/g, '')}`);
      show(`J9-12 ziyan ${tag}`, { hint: h, rows: f.rows, reqs: exportReqs(log), warnShown: rangeBad, toasts: f.toasts.slice(-2) });
      await close(p);
    }
    await p.getByLabel('Başlanğıc tarix').fill('');
    await p.getByLabel('Son tarix').fill('');
  });
  await step('kvartal sahib', async () => {
    await go(p, '/orchards');
    log.reqs.length = 0;
    await openExport(p);
    show('J9-2 kvartal initial', { value: await typeSel(p).inputValue(), hint: await hint(p) });
    const f = await download(p, `j9${width}-kvartal-sahib`);
    const raw = readFileSync(f.saved, 'utf8');
    show('J9-2/8 kvartal file', { name: f.name, rows: f.rows, head: f.head, bom: f.bom, allQuoted: f.allQuoted, crlf: raw.includes('\r\n'), reqs: exportReqs(log), toasts: f.toasts.slice(-2) });
    await pickFarm(p, 'Bütün bağlar');
    await openExport(p);
    const a = await download(p, `j9${width}-kvartal-all`);
    show('J9-11 kvartal all farms', { name: a.name, rows: a.rows, reqs: exportReqs(log) });
    await pickFarm(p, 'Quba Bağı');
  });
  await step('tabel', async () => {
    await go(p, '/field-work');
    await p.getByRole('button', { name: 'Davamiyyət tabeli', exact: true }).click();
    await wait(p, 1000);
    log.reqs.length = 0;
    await openExport(p);
    show('J9-5 tabel initial', { value: await typeSel(p).inputValue(), hint: await hint(p) });
    const f = await download(p, `j9${width}-tabel`);
    show('J9-5 tabel file', { name: f.name, rows: f.rows, head: f.head, reqs: exportReqs(log) });
  });
  await step('muhasib money off', async () => {
    await setRole(p, 'Mühasib', ['Maliyyə: Pul məbləğlərini görür']);
    await signOutIn(p, 'muhasib@shoomla.az');
    await go(p, '/orchards');
    await openExport(p);
    show('J9-10 muhasib options', await options(p));
    const f = await download(p, `j9${width}-kvartal-muhasib-nomoney`);
    show('J9-10 kvartal muhasib money off', { name: f.name, head: f.head, rows: f.rows });
    await go(p, '/materials');
    if (await p.getByRole('button', { name: 'İxrac', exact: true }).count()) {
      await openExport(p);
      await typeSel(p).selectOption('anbar');
      await wait(p, 800);
      const a = await download(p, `j9${width}-anbar-muhasib-nomoney`);
      show('money off anbar file', { name: a.name, head: a.head, rows: a.rows });
    } else show('money off anbar', 'no İxrac on /materials');
  });
  await step('operator', async () => {
    await signOutIn(p, 'operator@shoomla.az');
    await go(p, '/field-work');
    await openExport(p);
    show('J9-9 operator options', await options(p));
    show('J9-9 operator direct kvartal', await directFile(p, 'kvartal', { farmId: 'f1' }));
  });
} finally {
  await browser.close();
}
