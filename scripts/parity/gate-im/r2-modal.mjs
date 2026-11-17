// Gate IM round 2 (G-6, G-7): the shared ImportModal in every import (registry customers / suppliers / landowners,
// materials `anb`, field-work `fwj`): «Yaz» right after an edit (count, colour, transition) and after the answer; a
// failed dry run then the same text (and a typed-and-removed character); a dry run that keeps failing (one request per
// input, no storm); double click on «Yaz» with a slow write, Escape / outside click / «Bağla» while it runs.
// Usage: node scripts/parity/gate-im/r2-modal.mjs [width]   (writes out/r2/modal-app-{width}.txt)
import { appModal, chromium, flush, mswReset, mswUse, openApp, show, toasts } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const W = String(width);
const FW = 'Tarix;İş növü;Kvartal;Briqada;Say;Fakt;Qeyd';
const SETS = [
  { name: 'customers', route: '/registry/customers', api: '/v1/imports/parties', a: `Ad\nR2 Alıcı ${W}`, b: `Ad\nR2 Alıcı ${W}\nR2 Alıcı İki ${W}`, c: `Ad\nR2 Bərpa ${W}`, d: `Ad\nR2 Yazılan ${W}` },
  { name: 'suppliers', route: '/registry/suppliers', api: '/v1/imports/parties', a: `Ad\nR2 Təchizatçı ${W}`, b: `Ad\nR2 Təchizatçı ${W}\nR2 Təchizatçı İki ${W}`, c: `Ad\nR2 Bərpa T ${W}`, d: `Ad\nR2 Yazılan T ${W}` },
  { name: 'landowners', route: '/registry/landowners', api: '/v1/imports/parties', a: `Ad\nR2 Torpaq ${W}`, b: `Ad\nR2 Torpaq ${W}\nR2 Torpaq İki ${W}`, c: `Ad\nR2 Bərpa L ${W}`, d: `Ad\nR2 Yazılan L ${W}` },
  { name: 'stock', route: '/materials', api: '/v1/imports/stock', a: 'Material;Miqdar\nParsinka (stolba);4', b: 'Material;Miqdar\nParsinka (stolba);4\nAnker;2', c: 'Material;Miqdar\nAnker;6', d: 'Material;Miqdar;Qiymət (₼/vahid)\nAnker;7;1,5' },
  { name: 'journal', route: '/field-work', api: '/v1/imports/work-entries', a: `${FW}\n20.08.2026;Ot biçini;;;;;r2 a`, b: `${FW}\n20.08.2026;Ot biçini;;;;;r2 a\n21.08.2026;Ot biçini;;;;;r2 b`, c: `${FW}\n22.08.2026;Ot biçini;;;;;r2 c`, d: `${FW}\n23.08.2026;Ot biçini;Alma bağı · 2-ci kvartal;R2 briqada;2;5;r2 d` },
];

const browser = await chromium.launch();
try {
  for (const set of SETS) {
    const p = await openApp(browser, set.route, width, 900, 'sahib@shoomla.az');
    await p.locator('main h1').first().waitFor();
    await p.waitForTimeout(800);
    const errors = [];
    p.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    const dlg = () => p.locator('[role="dialog"]').last();
    const isOpen = async () => (await p.locator('[role="dialog"]').count()) > 0;
    const box = () => dlg().locator('textarea');
    const dry = [];
    const writes = [];
    p.on('request', (r) => {
      if (r.method() !== 'POST' || !r.url().includes(set.api)) return;
      if (/"dryRun":true/.test(r.postData() ?? '')) dry.push(Date.now());
      else writes.push(Date.now());
    });
    const save = () =>
      dlg()
        .getByRole('button', { name: /^Yaz — / })
        .evaluate((b) => {
          const c = getComputedStyle(b);
          return `${b.innerText.trim()} | disabled ${b.disabled} | ${c.backgroundColor} | ${c.cursor} | transition ${c.transitionDuration}`;
        });
    const T = (tag, v) => show(`${set.name} ${tag}`, v);

    await p.getByRole('button', { name: 'İmport', exact: true }).click();
    await p.waitForTimeout(400);
    // G-7: an answered text, then an edit: «Yaz» at once, during the debounce, while fetching, after the answer.
    await box().fill(set.a);
    await p.waitForTimeout(1200);
    T('A answered', await save());
    await box().fill(set.b);
    T('B0 right after the edit', await save());
    await p.waitForTimeout(150);
    T('B1 +150 ms', await save());
    await p.waitForTimeout(250);
    T('B2 +400 ms', await save());
    await p.waitForTimeout(900);
    T('B3 answered', { save: await save(), counts: (await appModal(p)).counts });

    // G-6: a failed dry run, the backend recovers, the same text again.
    await mswUse(p, 'post', set.api, 'dry500');
    dry.length = 0;
    await box().fill(set.c);
    await p.waitForTimeout(1300);
    let m = await appModal(p);
    T('C1 failed', { error: m.error, counts: m.counts, save: await save(), dryRuns: dry.length });
    await mswReset(p);
    await box().fill(set.c);
    await p.waitForTimeout(1300);
    m = await appModal(p);
    T('C2 same text after recovery', { error: m.error, counts: m.counts, save: await save(), dryRuns: dry.length });

    // A failure, then a character typed and removed (the text ends the same).
    await mswUse(p, 'post', set.api, 'dry500');
    await box().fill(set.a);
    await p.waitForTimeout(1300);
    T('D1 failed', (await appModal(p)).error);
    await mswReset(p);
    await box().focus();
    await p.keyboard.press('End');
    await p.keyboard.type('x');
    await p.keyboard.press('Backspace');
    await p.waitForTimeout(1300);
    m = await appModal(p);
    T('D2 typed and removed', { error: m.error, counts: m.counts, save: await save() });

    // A dry run that keeps failing: one request per input, none while idle.
    await mswUse(p, 'post', set.api, 'dry500');
    dry.length = 0;
    await box().fill(set.b);
    await p.waitForTimeout(1300);
    const afterFirst = dry.length;
    await box().fill(set.b);
    await p.waitForTimeout(1300);
    const afterSecond = dry.length;
    await p.waitForTimeout(3000);
    T('E keeps failing', { afterFirst, afterSecondSameText: afterSecond, afterIdle3s: dry.length, error: (await appModal(p)).error, save: await save() });
    await mswReset(p);

    // Double click on «Yaz» with a slow write; Escape, an outside click and «Bağla» while it runs.
    await mswUse(p, 'post', set.api, 'writeDelay');
    await box().fill(set.d);
    await p.waitForTimeout(1300);
    T('F0 before', await save());
    writes.length = 0;
    await dlg().getByRole('button', { name: /^Yaz — / }).dblclick();
    await p.waitForTimeout(200);
    const during = await save();
    const bagla = await dlg().getByRole('button', { name: 'Bağla', exact: true }).isDisabled();
    await p.keyboard.press('Escape');
    await p.waitForTimeout(150);
    await p.mouse.click(3, 3);
    await p.waitForTimeout(150);
    T('F1 during slow write', { open: await isOpen(), save: during, bağlaDisabled: bagla, busy: await dlg().getByRole('button', { name: /^Yaz — / }).getAttribute('aria-busy').catch(() => null) });
    await p.waitForTimeout(2300);
    T('F2 after', { open: await isOpen(), writes: writes.length, toast: await toasts(p) });
    await mswReset(p);
    T('ERR', errors);
    await p.context().close();
  }
} catch (error) {
  show('ERROR', String(error).slice(0, 400));
} finally {
  await browser.close();
  flush(`modal-app-${width}.txt`);
}
