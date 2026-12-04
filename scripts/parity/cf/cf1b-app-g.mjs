// Slice CF1b (live check, app-only confirms C1..C24 of group G): each ConfirmDialog opened once on the mock (5173) and
// measured by runConfirm (frame, Tab x3, Escape, focus after close). The measured confirm is never confirmed. States the
// seed lacks are reached on the mock only: a UI save (PHI resolve, capex figure, forecast, kassa grant) or a row pushed
// into the in-page mock module (archived lake, created role), then an in-app navigation (a reload would reset the mock).
// Usage: node scripts/parity/cf/cf1b-app-g.mjs <width> [part|all]
//   parts: phi, capex, fc, lake, parcel, cat, copy, kassa, mat, party, role, staff, lock, user
import { openApp } from '../proto.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { show, wait, step, runConfirm, buttons } from './cf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part === x;
const btn = (p, re) => p.locator('button:visible').filter({ hasText: re });
const dialog = (p) => p.locator('[role="dialog"]').last();
const KASSA_HINT = 'Kassa icazəsi — kim pul verə / qəbul edə bilər';

/** Mock only: import a mock module in the page (the same instance the MSW handlers hold) and run `fnSrc(mod)`. */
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
/** An in-app navigation (popstate), so the mock keeps what was written; `state` is the router's location state. */
const spaGo = async (p, path, state = null) => {
  await p.evaluate(
    ({ path, state }) => {
      const idx = (history.state?.idx ?? 0) + 1;
      history.pushState({ usr: state, key: `cf1b${idx}`, idx }, '', path);
      dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
    },
    { path, state },
  );
  await wait(p, 1500);
};
const focusText = (p) =>
  p.evaluate(() => {
    const a = document.activeElement;
    return !a || a === document.body ? 'body' : `${a.tagName} «${(a.innerText || a.getAttribute('aria-label') || '').trim().slice(0, 40)}»`;
  });
const run = (tag, path, open, email) =>
  step(tag, async () => {
    const p = await openApp(browser, path, width, 900, email);
    try {
      await wait(p, 1200);
      await open(p);
      await wait(p, 300);
      await dialog(p).waitFor({ timeout: 5000 });
      show(`${tag} opener (focus when the confirm opened is inside it; opener per caller below)`, await focusText(p));
      await runConfirm(p, tag);
    } catch (e) {
      show(`${tag} page buttons`, await buttons(p));
      throw e;
    } finally {
      await p.context().close();
    }
  });
/** Click a switch and log it (its label), so the focus after close can be compared to it. */
const clickLogged = async (p, tag, loc) => {
  show(`${tag} opener`, await loc.evaluate((e) => `${e.tagName} ${e.getAttribute('role')} «${(e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 40)}»`));
  await loc.click();
};

const browser = await launch();
try {
  // C1 PHI undo: Sİ-027 (we-22, f1) carries a PHI flag; resolve it on the mock first, then «Geri al».
  if (on('phi')) await run('C1-PHI', '/', async (p) => {
    await spaGo(p, '/field-work', { openEntry: { id: 'we-22', farmId: 'f1' } });
    const d = dialog(p);
    if (!(await d.locator('button').filter({ hasText: /^Geri al$/ }).count())) {
      await d.locator('button').filter({ hasText: /^Partiya həll edildi$/ }).click();
      await d.getByPlaceholder(/^Səbəb — məs\. partiya/).fill('CF1b sınaq');
      await d.locator('button').filter({ hasText: /^Təsdiq et$/ }).click();
      await wait(p, 1500);
    }
    await clickLogged(p, 'C1-PHI', d.locator('button').filter({ hasText: /^Geri al$/ }).first());
  });

  // C2 capex clear: write 1000 on the mock (no-op if equal), then save an empty figure.
  if (on('capex')) await run('C2-CAPEX', '/finance?tab=capex', async (p) => {
    const input = () => p.locator('main input[inputmode="decimal"]:visible').first();
    await btn(p, /^Dəyiş$/).first().click();
    await input().fill('1000');
    await input().press('Enter');
    await wait(p, 1500);
    show('C2-CAPEX figure after write', (await p.locator('main').innerText()).match(/İlkin[^\n]*\n[^\n]*\n?[^\n]*/)?.[0] ?? '?');
    await btn(p, /^Dəyiş$/).first().click();
    await input().fill('');
    await clickLogged(p, 'C2-CAPEX', btn(p, /^Saxla$/).first());
  });

  // C3 forecast clear: save 5 t × 1 on the first kvartal, then save it empty.
  if (on('fc')) await run('C3-FC', '/finance?tab=cost-price', async (p) => {
    await wait(p, 800);
    await p.getByRole('button', { name: /^Proqnoz/ }).first().click();
    await wait(p, 700);
    const inputs = p.locator('main input[inputmode="decimal"]');
    await inputs.nth(0).fill('5');
    await inputs.nth(1).fill('1');
    await wait(p, 600);
    await btn(p, /^Saxla$/).first().click();
    await wait(p, 1800);
    await inputs.nth(0).fill('');
    await wait(p, 400);
    await clickLogged(p, 'C3-FC', btn(p, /^Saxla$/).first());
  });

  // C9 lake restore: lake-f1-1 archived in the mock fixtures, then the archive list's «Geri qaytar».
  if (on('lake')) await run('C9-LAKE', '/', async (p) => {
    show('C9-LAKE inject', await inMock(p, 'fixtures.ts', `(m) => { const l = m.LAKES.find((x) => x.id === 'lake-f1-1'); if (!l) return 'no lake'; Object.assign(l, { archived: true, archiveReason: 'CF1b sınaq', archivedAt: new Date().toISOString(), archivedById: null }); return 'ok'; }`));
    await spaGo(p, '/irrigation');
    await p.getByRole('tab', { name: /Göllər/ }).or(btn(p, /^Göllər/)).first().click();
    await wait(p, 900);
    await btn(p, /Arxiv göllər/).first().click();
    await wait(p, 400);
    await clickLogged(p, 'C9-LAKE', btn(p, /^Geri qaytar$/).first());
  });

  // C12 parcel restore: sezon@ owns the seeded archived kvartal f5k44.
  if (on('parcel')) await run('C12-PARCEL', '/orchards', async (p) => {
    // f5k44 is on «Böyük Bağ»; sezon@ opens on «Sezon Bağı».
    await btn(p, /^Sezon Bağı$/).first().click();
    await wait(p, 500);
    await p.getByRole('menuitemradio', { name: /Böyük Bağ/ }).first().click();
    await wait(p, 1500);
    await p.locator('main summary').filter({ hasText: /Arxivdə/ }).first().click();
    await wait(p, 400);
    await clickLogged(p, 'C12-PARCEL', btn(p, /^Geri qaytar$/).first());
  }, 'sezon@shoomla.az');

  // C13 catalog deactivate.
  if (on('cat')) await run('C13-CAT', '/registry/products', async (p) => {
    await clickLogged(p, 'C13-CAT', p.locator('main [role="switch"][aria-checked="true"]:visible').first());
  });

  // C15 copy roles.
  if (on('copy')) await run('C15-COPY', '/registry/users', async (p) => {
    await clickLogged(p, 'C15-COPY', btn(p, /^Başqa bağdan köçür$/).first());
  });

  /** The first non-Sahib row's kassa modal (a Sahib row only toasts). */
  const openKassa = async (p) => {
    const cells = p.locator(`main button[aria-label="${KASSA_HINT}"]:visible`);
    const n = await cells.count();
    for (let i = 0; i < n; i++) {
      await cells.nth(i).click();
      await wait(p, 900);
      if (await p.locator('[role="dialog"]').count()) return show('kassa row', i);
    }
    throw new Error(`no kassa modal (${n} cells)`);
  };
  /** Switch `loc` off: if it is off, grant it on the mock first. */
  const offFrom = async (p, tag, loc) => {
    if ((await loc.getAttribute('aria-checked')) !== 'true') {
      await loc.click();
      await wait(p, 1500);
      show(`${tag} granted first`, await loc.getAttribute('aria-checked'));
    }
    await clickLogged(p, tag, loc);
  };

  // C17 kassa revoke: a switch inside the kassa modal.
  if (on('kassa')) await run('C17-KASSA', '/registry/users', async (p) => {
    await openKassa(p);
    const sw = p.locator('[role="dialog"] [role="group"] [role="switch"]').first();
    await offFrom(p, 'C17-KASSA', sw);
  });

  // C23 user kassa lock: the lock box switch, the last switch of the kassa modal.
  if (on('lock')) await run('C23-LOCK', '/registry/users', async (p) => {
    await openKassa(p);
    await offFrom(p, 'C23-LOCK', p.locator('[role="dialog"] [role="switch"]').last());
  });

  // C18 material clear values: Topaz 100 EC (Gübrə-dərman with label values) moved to İnventar and saved.
  if (on('mat')) await run('C18-MAT', '/registry/materials', async (p) => {
    const edit = p.getByRole('button', { name: 'Redaktə et: Topaz 100 EC' });
    if (await edit.count()) await edit.first().click();
    // At 390 the list is cards: Topaz is the first card with «Redaktə» (the system rows above have none); checked below.
    else await btn(p, /^Redaktə$/).first().click();
    await wait(p, 900);
    show('C18-MAT form name', await dialog(p).locator('input').first().inputValue());
    await dialog(p).locator('select:has(option[value="AGROCHEMICAL"])').selectOption('INVENTORY');
    await wait(p, 300);
    await clickLogged(p, 'C18-MAT', dialog(p).locator('button:visible').filter({ hasText: /^(Yadda saxla|Saxla)$/ }).last());
  });

  // C19 party deactivate.
  if (on('party')) await run('C19-PARTY', '/registry/customers', async (p) => {
    await clickLogged(p, 'C19-PARTY', p.locator('main [role="switch"][aria-checked="true"]:visible').first());
  });

  // C21 role delete: a created role pushed into the mock, its pencil, «Rolu sil».
  if (on('role')) await run('C21-ROLE', '/', async (p) => {
    const orgId = await inMock(p, 'users.ts', `(m) => m.ACCOUNTS['u-owner']?.orgId ?? null`);
    show('C21-ROLE inject', await inMock(p, 'roles.ts', `(m) => { const r = m.addCustomRole(${JSON.stringify(orgId ?? 'org-main')}, 'CF1b rol', 'VIEWER'); return r.id; }`));
    await spaGo(p, '/registry/users');
    await p.getByRole('button', { name: 'Rolun icazələrini redaktə et: CF1b rol' }).first().click();
    await wait(p, 900);
    await clickLogged(p, 'C21-ROLE', btn(p, /^Rolu sil$/).last());
  });

  // C22 staff leave.
  if (on('staff')) await run('C22-STAFF', '/registry/staff', async (p) => {
    await clickLogged(p, 'C22-STAFF', p.locator('main [role="switch"][aria-checked="true"]:visible').first());
  });

  // C24 user deactivate: a users row switch (the own row has none).
  if (on('user')) await run('C24-USER', '/registry/users', async (p) => {
    await clickLogged(p, 'C24-USER', p.locator('main [role="switch"][aria-checked="true"]:visible').first());
  });
} finally {
  await browser.close();
}
