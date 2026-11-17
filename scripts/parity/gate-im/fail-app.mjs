// Gate IM round 1: failed requests and a slow write on the three imports and the registry export (MSW runtime
// overrides, lib.mswUse). Usage: node scripts/parity/gate-im/fail-app.mjs [width]   (writes out/fail-app-{width}.txt)
import { appModal, chromium, flush, mswReset, mswUse, openApp, show, toasts } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const SETS = [
  { name: 'parties', route: '/registry/customers', api: '/v1/imports/parties', text: 'Ad\nGate Uğursuz Alıcı' },
  { name: 'stock', route: '/materials', api: '/v1/imports/stock', text: 'Material;Miqdar\nParsinka (stolba);4' },
  { name: 'journal', route: '/field-work', api: '/v1/imports/work-entries', text: 'Tarix;İş növü;Kvartal;Briqada;Say;Fakt;Qeyd\n20.08.2026;Ot biçini;Alma bağı · 2-ci kvartal;Gate briqada;3;12;gate' },
];
try {
  for (const set of SETS) {
    const p = await openApp(browser, set.route, width, 900, 'sahib@shoomla.az');
    await p.locator('main h1').first().waitFor();
    await p.waitForTimeout(800);
    const dlg = () => p.locator('[role="dialog"]').last();
    const isOpen = async () => (await p.locator('[role="dialog"]').count()) > 0;
    const open = async () => { await p.getByRole('button', { name: 'İmport', exact: true }).click(); await p.waitForTimeout(400); };
    const paste = async (text) => { await dlg().locator('textarea').fill(text); await p.waitForTimeout(1000); };
    const close = async () => { if (await isOpen()) { await dlg().getByRole('button', { name: 'Bağla', exact: true }).click(); await p.waitForTimeout(300); } };
    const writes = [];
    p.on('request', (r) => { if (r.method() === 'POST' && r.url().includes(set.api) && /"dryRun":false/.test(r.postData() ?? '')) writes.push(1); });

    show(`${set.name} msw override`, await mswUse(p, 'post', set.api, 'dry500'));
    await open();
    await paste(set.text);
    const m1 = await appModal(p);
    show(`${set.name} R1 dry run 500`, { counts: m1.counts, error: m1.error, rows: m1.rows, save: m1.save });
    await close();
    await mswReset(p);

    await mswUse(p, 'post', set.api, 'write500');
    await open();
    await paste(set.text);
    show(`${set.name} R2a before write`, (await appModal(p)).save);
    await dlg().getByRole('button', { name: /^Yaz — / }).click();
    await p.waitForTimeout(1500);
    show(`${set.name} R2 write 500`, { open: await isOpen(), m: await appModal(p), toast: await toasts(p), writes: writes.length });
    await close();
    await mswReset(p);

    await mswUse(p, 'post', set.api, 'writeError');
    await open();
    await paste(set.text);
    await dlg().getByRole('button', { name: /^Yaz — / }).click();
    await p.waitForTimeout(1500);
    show(`${set.name} R3 write network error`, { open: await isOpen(), save: (await appModal(p))?.save, toast: await toasts(p) });
    await close();
    await mswReset(p);

    // A slow write: Escape, an outside click and «Bağla» while it runs.
    await mswUse(p, 'post', set.api, 'writeDelay');
    await open();
    await paste(set.text);
    writes.length = 0;
    await dlg().getByRole('button', { name: /^Yaz — / }).click();
    await p.waitForTimeout(250);
    const during = await appModal(p);
    const closeBtn = await dlg().getByRole('button', { name: 'Bağla', exact: true }).isDisabled();
    await p.keyboard.press('Escape');
    await p.waitForTimeout(150);
    await p.mouse.click(5, 5);
    await p.waitForTimeout(150);
    show(`${set.name} S1 during slow write`, { open: await isOpen(), save: during?.save, bağlaDisabled: closeBtn, busy: await dlg().getByRole('button', { name: /^Yaz — / }).getAttribute('aria-busy').catch(() => null) });
    await p.waitForTimeout(2200);
    show(`${set.name} S2 after slow write`, { open: await isOpen(), toast: await toasts(p), writes: writes.length });
    await mswReset(p);
    if (set.name === 'parties') {
      await mswUse(p, 'get', '/v1/parties/export', 'get500');
      const dls = [];
      p.on('download', (d) => dls.push(d));
      await p.getByRole('button', { name: 'İxrac', exact: true }).click();
      await p.waitForTimeout(1200);
      const btn = p.getByRole('button', { name: 'İxrac', exact: true });
      show('parties X1 export 500', { downloads: dls.length, toast: await toasts(p), disabled: await btn.isDisabled() });
      await mswReset(p);
    }
    await p.context().close();
  }
} catch (error) {
  show('ERROR', String(error).slice(0, 400));
} finally {
  await browser.close();
  flush(`fail-app-${width}.txt`);
}
