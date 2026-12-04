// Gate CF1 round 1: the app's prototype-framed confirms (variants A-F) on the mock (5173), sahib@ (SAL as yeni@).
// States the seed lacks are injected into the in-page mock module (a closed lot, a manual Ziyan row), never reached by
// confirming. Usage: timeout 280 node scripts/parity/gates/cf/gate-app.mjs <width> [part|all]
//   parts: lot, lotre, ship, sal, lake, irdel, irend, ircx, ziyan, deact, party, catdel, stale
import { openApp } from '../../proto.mjs';
import { launch } from '../bg5/lock.mjs';
import { gate, show, wait, step, btn, dialog, act, top } from './gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part.split(',').includes(x);
const inMock = (p, file, fnSrc) =>
  p.evaluate(
    async ({ file, fnSrc }) => {
      const names = performance.getEntriesByType('resource').map((e) => e.name);
      const url = names.find((n) => n.includes(`/src/mocks/${file}`)) ?? `/src/mocks/${file}`;
      const mod = await import(url);
      return new Function('mod', `return (${fnSrc})(mod)`)(mod);
    },
    { file, fnSrc },
  );
const spaGo = async (p, path) => {
  await p.evaluate((path) => {
    const idx = (history.state?.idx ?? 0) + 1;
    history.pushState({ usr: null, key: `gcf${idx}`, idx }, '', path);
    dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
  }, path);
  await wait(p, 1500);
};
const page = async (path, email) => {
  const p = await openApp(browser, path, width, 900, email);
  await wait(p, 1200);
  return p;
};
const run = (tag, path, fn, email) =>
  step(tag, async () => {
    const p = await page(path, email);
    try {
      await fn(p);
    } finally {
      await p.context().close();
    }
  });
const rowOf = (p, re) => p.locator('main tbody tr, main [role="row"]').filter({ hasText: re }).first();

const browser = await launch();
try {
  if (on('lot')) await run('LOT', '/finance?tab=storage-lots', async (p) => {
    await rowOf(p, /LT-/).click();
    await wait(p, 800);
    await gate(p, 'LOT', (q) => btn(q, /^Yekunlaşdır$/).first().click());
  });

  if (on('lotre')) await run('LOTRE', '/', async (p) => {
    show('LOTRE inject', await inMock(p, 'db.ts', `(m) => { const l = m.db.storageLots[0]; l.status = 'CLOSED'; l.closed = { closedAt: new Date().toISOString(), closedByName: 'Sahib' }; return l.docNo; }`));
    await spaGo(p, '/finance?tab=storage-lots');
    await btn(p, /^Yekun/).first().click();
    await wait(p, 900);
    await rowOf(p, /LT-001/).click();
    await wait(p, 800);
    await gate(p, 'LOTRE', (q) => btn(q, /^Yenidən aç/).first().click(), undefined, { parts: true });
  });

  if (on('ship')) await run('SHIP', '/finance?tab=shipments', async (p) => {
    await rowOf(p, /GS-/).click();
    await wait(p, 800);
    await gate(p, 'SHIP', (q) => btn(q, /^Göndərməni sonlandır$/).first().click());
  });

  if (on('sal')) await run('SAL', '/registry/config', async (p) => {
    const open = async (q) => {
      await q.locator('main input[type="month"]').first().fill('2026-08');
      await wait(q, 300);
      await btn(q, /^Təsdiqlə/).first().click();
    };
    await gate(p, 'SAL', open, (q) => btn(q, /^Təsdiqlə/).first().click());
  }, 'yeni@shoomla.az');

  if (on('lake')) await run('LAKE', '/irrigation', async (p) => {
    await p.getByRole('tab', { name: /Göllər/ }).or(btn(p, /^Göllər/)).first().click();
    await wait(p, 900);
    const n = await btn(p, /^Redaktə$/).count();
    show('LAKE lakes', n);
    const seen = [];
    for (let i = 0; i < n; i++) {
      await btn(p, /^Redaktə$/).nth(i).click();
      await wait(p, 700);
      await btn(p, /^Sil \/ Arxiv$|^Sil$/).last().click();
      await dialog(p).waitFor();
      await wait(p, 500);
      const t = await top(p);
      seen.push(t);
      const isArchive = !/^Gölü sil/.test(String(t));
      const kind = isArchive ? 'ARCHIVE' : 'DELETE';
      if (!seen.slice(0, -1).some((x) => /^Gölü sil/.test(String(x)) === !isArchive)) {
        // First of its kind: close and run the gate on it.
        await dialog(p).locator('button').filter({ hasText: /^İmtina$/ }).click();
        await wait(p, 400);
        await gate(p, `LAKE ${kind} #${i}`, (q) => btn(q, /^Sil \/ Arxiv$|^Sil$/).last().click(), undefined, { parts: isArchive });
        show(`LAKE ${kind} after`, { top: await top(p), focus: await act(p) });
      } else {
        await dialog(p).locator('button').filter({ hasText: /^İmtina$/ }).click();
        await wait(p, 400);
      }
      // Close the edit card if still open.
      if (await top(p)) {
        await dialog(p).locator('button[aria-label="Bağla"]').first().click();
        await wait(p, 500);
      }
    }
    show('LAKE titles', seen);
  });

  if (on('irdel')) await run('IRDEL', '/irrigation', async (p) => {
    await btn(p, /^Bitmiş/).first().click();
    await wait(p, 700);
    await gate(p, 'IRDEL', (q) => btn(q, /^Sil$/).first().click());
  });

  if (on('irend')) await run('IREND', '/irrigation', async (p) => {
    await gate(p, 'IREND', (q) => btn(q, /^Sonlandır$/).first().click());
  });

  if (on('ircx')) await run('IRCX', '/irrigation', async (p) => {
    await p.getByRole('tab', { name: /Jurnal/ }).or(btn(p, /^Jurnal/)).first().click();
    await wait(p, 900);
    await gate(p, 'IRCX', (q) => btn(q, /^Ləğv$/).first().click());
  });

  if (on('ziyan')) await run('ZIYAN', '/finance', async (p) => {
    show('ZIYAN inject', await inMock(p, 'db.ts', `(m) => { const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10); m.db.writeOffs.push({ id: 'wo-gcf', farmId: 'f1', businessDate: today, category: 'OTHER', parcelId: null, description: 'Gate CF sınaq', quantityMilli: null, unit: null, value: null, reason: null, materialId: null, machineId: null, createdByName: 'Sahib', createdAt: new Date().toISOString() }); return m.db.writeOffs.length; }`));
    await p.getByRole('tab', { name: /Ziyan/ }).or(btn(p, /^Ziyan/)).first().click();
    await wait(p, 1500);
    show('ZIYAN × buttons', await p.locator('button[aria-label$="— sil"]:visible').count());
    await gate(p, 'ZIYAN', (q) => q.locator('button[aria-label$="— sil"]:visible').first().click(), undefined, { parts: true });
  });

  if (on('deact')) await run('DEACT', '/registry/products', async (p) => {
    await gate(p, 'DEACT', (q) => q.locator('main [role="switch"][aria-checked="true"]:visible').first().click());
  });

  const openParty = async (q) => {
    if (width >= 820) await q.locator('main tbody tr button:visible').first().click();
    else await q.locator('main button:visible').filter({ hasText: /MMC|ASC|Market/ }).first().click();
    await wait(q, 800);
    await q.locator('[role="dialog"] button:visible').filter({ hasText: /^Sil$/ }).last().click();
  };
  if (on('party')) await run('PARTY', '/registry/customers', async (p) => {
    await gate(p, 'PARTY', openParty, openParty, { parts: true });
  });

  if (on('catdel')) await run('CATDEL', '/registry/units', async (p) => {
    const open = async (q) => {
      if (width >= 820) await q.locator('main tbody tr button:visible').last().click();
      else await q.locator('main button:visible').filter({ hasText: /^test$|^kq$|^ədəd$/ }).first().click();
      await wait(q, 800);
      await q.locator('[role="dialog"] button:visible').filter({ hasText: /^Sil$/ }).last().click();
    };
    await gate(p, 'CATDEL', open, open);
  });

  // Stale `lastOpener`: row A detail opened by keyboard and closed; row B detail opened by a click on a bare cell,
  // its «Sil», Escape: where does focus go?
  if (on('stale') && width >= 820) await run('STALE', '/registry/customers', async (p) => {
    const names = p.locator('main tbody tr button:visible');
    const a = await names.nth(0).innerText();
    const b = await names.nth(1).innerText();
    await names.nth(0).focus();
    await p.keyboard.press('Enter');
    await dialog(p).waitFor();
    await wait(p, 500);
    show('STALE detail A', await top(p));
    await p.keyboard.press('Escape');
    await wait(p, 500);
    show('STALE after detail A closed', { top: await top(p), focus: await act(p) });
    // A click that does not move focus (as Safari / Firefox on macOS do for a button click): a dispatched click event.
    const noFocusClick = (loc) => loc.evaluate((e) => e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })));
    const rowB = p.locator('main tbody tr').nth(1).locator('button:visible').first();
    const bName = await rowB.innerText();
    await noFocusClick(rowB);
    await wait(p, 800);
    show('STALE detail B', { top: await top(p), focus: await act(p), rowA: a, rowB: bName, wrongB: b });
    await noFocusClick(p.locator('[role="dialog"] button:visible').filter({ hasText: /^Sil$/ }).last());
    await dialog(p).waitFor();
    await wait(p, 600);
    show('STALE confirm B', await top(p));
    await p.keyboard.press('Escape');
    await wait(p, 600);
    show('STALE focus after confirm B closed', { top: await top(p), focus: await act(p), rowA: a, rowB: bName });
    // Same on a plain confirm: the 3rd row's active switch clicked without focus.
    const sw = p.locator('main tbody tr').nth(2).locator('[role="switch"][aria-checked="true"]');
    if (await sw.count()) {
      const label = await sw.first().getAttribute('aria-label');
      await p.locator('body').focus().catch(() => {});
      await noFocusClick(sw.first());
      await dialog(p).waitFor();
      await wait(p, 500);
      show('STALE switch confirm', { top: await top(p), opener: label });
      await p.keyboard.press('Escape');
      await wait(p, 600);
      show('STALE focus after switch confirm closed', { top: await top(p), focus: await act(p), opener: label });
    } else show('STALE switch', 'no active switch on row 3');
  });

  // Lake archive: the second lake (usage) on a fresh page.
  if (on('lakearch')) await run('LAKEARCH', '/irrigation', async (p) => {
    await p.getByRole('tab', { name: /Göllər/ }).or(btn(p, /^Göllər/)).first().click();
    await wait(p, 900);
    const n = await btn(p, /^Redaktə$/).count();
    for (let i = n - 1; i >= 0; i--) {
      await btn(p, /^Redaktə$/).nth(i).click();
      await wait(p, 700);
      await btn(p, /^Sil \/ Arxiv$|^Sil$/).last().click();
      await dialog(p).waitFor();
      await wait(p, 500);
      const t = String(await top(p));
      show(`LAKEARCH #${i} title`, t);
      if (/^Gölü sil/.test(t)) return show('LAKEARCH', 'no lake with usage found (last tried is a delete)');
      await dialog(p).locator('button').filter({ hasText: /^İmtina$/ }).click();
      await wait(p, 400);
      await gate(p, `LAKEARCH #${i}`, (q) => btn(q, /^Sil \/ Arxiv$|^Sil$/).last().click(), undefined, { parts: true });
      return;
    }
  });
} finally {
  await browser.close();
}
