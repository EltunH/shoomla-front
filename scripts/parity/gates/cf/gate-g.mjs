// Gate CF1 round 1: the variant G confirms (no prototype frame, Q709 a) and the roles, on the mock (5173). Openers
// follow the builder's `scripts/parity/cf/cf1b-app-g.mjs`; mock states it lacks are reached by a plain UI save or an
// in-page mock push, never by confirming. The PHI undo (C1) is skipped when the seed has no resolved PHI (reaching it
// needs a confirm). Usage: timeout 280 node scripts/parity/gates/cf/gate-g.mjs <width> [part,...|all]
//   parts: phi, capex, fc, lake, parcel, cat, copy, kassa, lock, mat, party, role, staff, user, roles
import { openApp } from '../../proto.mjs';
import { launch } from '../bg5/lock.mjs';
import { gate, show, wait, step, btn, dialog } from './gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part.split(',').includes(x);
const KASSA_HINT = 'Kassa icazəsi — kim pul verə / qəbul edə bilər';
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
const spaGo = async (p, path, state = null) => {
  await p.evaluate(
    ({ path, state }) => {
      const idx = (history.state?.idx ?? 0) + 1;
      history.pushState({ usr: state, key: `gcfg${idx}`, idx }, '', path);
      dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
    },
    { path, state },
  );
  await wait(p, 1500);
};
const run = (tag, path, fn, email) =>
  step(tag, async () => {
    const p = await openApp(browser, path, width, 900, email);
    try {
      await wait(p, 1200);
      await fn(p);
    } finally {
      await p.context().close();
    }
  });
const sw = (p) => p.locator('main [role="switch"][aria-checked="true"]:visible').first();

const browser = await launch();
try {
  if (on('phi')) await run('C1-PHI', '/', async (p) => {
    await spaGo(p, '/field-work', { openEntry: { id: 'we-22', farmId: 'f1' } });
    const undo = dialog(p).locator('button').filter({ hasText: /^Geri al$/ });
    if (!(await undo.count())) return show('C1-PHI', 'skipped: no resolved PHI in the seed (reaching it needs a confirm)');
    await gate(p, 'C1-PHI', () => undo.first().click());
  });

  if (on('capex')) await run('C2-CAPEX', '/finance?tab=capex', async (p) => {
    const input = () => p.locator('main input[inputmode="decimal"]:visible').first();
    await btn(p, /^Dəyiş$/).first().click();
    await input().fill('1000');
    await input().press('Enter');
    await wait(p, 1500);
    await btn(p, /^Dəyiş$/).first().click();
    await input().fill('');
    await gate(p, 'C2-CAPEX', (q) => btn(q, /^Saxla$/).first().click());
  });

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
    await gate(p, 'C3-FC', (q) => btn(q, /^Saxla$/).first().click());
  });

  if (on('lake')) await run('C9-LAKE', '/', async (p) => {
    show('C9-LAKE inject', await inMock(p, 'fixtures.ts', `(m) => { const l = m.LAKES.find((x) => x.id === 'lake-f1-1'); if (!l) return 'no lake'; Object.assign(l, { archived: true, archiveReason: 'gate', archivedAt: new Date().toISOString(), archivedById: null }); return 'ok'; }`));
    await spaGo(p, '/irrigation');
    await p.getByRole('tab', { name: /Göllər/ }).or(btn(p, /^Göllər/)).first().click();
    await wait(p, 900);
    await btn(p, /Arxiv göllər/).first().click();
    await wait(p, 400);
    await gate(p, 'C9-LAKE', (q) => btn(q, /^Geri qaytar$/).first().click());
  });

  if (on('parcel')) await run('C12-PARCEL', '/orchards', async (p) => {
    await btn(p, /^Sezon Bağı$/).first().click();
    await wait(p, 500);
    await p.getByRole('menuitemradio', { name: /Böyük Bağ/ }).first().click();
    await wait(p, 1500);
    await p.locator('main summary').filter({ hasText: /Arxivdə/ }).first().click();
    await wait(p, 400);
    await gate(p, 'C12-PARCEL', (q) => btn(q, /^Geri qaytar$/).first().click());
  }, 'sezon@shoomla.az');

  if (on('cat')) await run('C13-CAT', '/registry/products', async (p) => {
    await gate(p, 'C13-CAT', (q) => sw(q).click());
  });

  if (on('copy')) await run('C15-COPY', '/registry/users', async (p) => {
    await gate(p, 'C15-COPY', (q) => btn(q, /^Başqa bağdan köçür$/).first().click());
  });

  const openKassa = async (p) => {
    const cells = p.locator(`main button[aria-label="${KASSA_HINT}"]:visible`);
    const n = await cells.count();
    for (let i = 0; i < n; i++) {
      await cells.nth(i).click();
      await wait(p, 900);
      if (await p.locator('[role="dialog"]').count()) return;
    }
    throw new Error(`no kassa modal (${n} cells)`);
  };
  const offFrom = async (p, loc) => {
    if ((await loc.getAttribute('aria-checked')) !== 'true') {
      await loc.click();
      await wait(p, 1500);
    }
  };
  if (on('kassa')) await run('C17-KASSA', '/registry/users', async (p) => {
    await openKassa(p);
    const s = p.locator('[role="dialog"] [role="group"] [role="switch"]').first();
    await offFrom(p, s);
    await gate(p, 'C17-KASSA', () => s.click());
  });

  if (on('lock')) await run('C23-LOCK', '/registry/users', async (p) => {
    await openKassa(p);
    const s = p.locator('[role="dialog"] [role="switch"]').last();
    await offFrom(p, s);
    await gate(p, 'C23-LOCK', () => s.click());
  });

  if (on('mat')) await run('C18-MAT', '/registry/materials', async (p) => {
    const edit = p.getByRole('button', { name: 'Redaktə et: Topaz 100 EC' });
    if (await edit.count()) await edit.first().click();
    else await btn(p, /^Redaktə$/).first().click();
    await wait(p, 900);
    await dialog(p).locator('select:has(option[value="AGROCHEMICAL"])').selectOption('INVENTORY');
    await wait(p, 300);
    const save = (q) => q.locator('[role="dialog"] button:visible').filter({ hasText: /^(Yadda saxla|Saxla)$/ }).last().click();
    await gate(p, 'C18-MAT', save);
  });

  if (on('party')) await run('C19-PARTY', '/registry/customers', async (p) => {
    await gate(p, 'C19-PARTY', (q) => sw(q).click());
  });

  if (on('role')) await run('C21-ROLE', '/', async (p) => {
    const orgId = await inMock(p, 'users.ts', `(m) => m.ACCOUNTS['u-owner']?.orgId ?? null`);
    show('C21-ROLE inject', await inMock(p, 'roles.ts', `(m) => m.addCustomRole(${JSON.stringify(orgId ?? 'org-main')}, 'Gate rol', 'VIEWER').id`));
    await spaGo(p, '/registry/users');
    await p.getByRole('button', { name: 'Rolun icazələrini redaktə et: Gate rol' }).first().click();
    await wait(p, 900);
    await gate(p, 'C21-ROLE', (q) => btn(q, /^Rolu sil$/).last().click());
  });

  if (on('staff')) await run('C22-STAFF', '/registry/staff', async (p) => {
    await gate(p, 'C22-STAFF', (q) => sw(q).click());
  });

  if (on('user')) await run('C24-USER', '/registry/users', async (p) => {
    await gate(p, 'C24-USER', (q) => sw(q).click());
  });

  // View-only roles: no confirm opener on the registry and finance screens.
  if (on('roles'))
    for (const email of ['baxis@shoomla.az', 'sezonbaxis@shoomla.az', 'muhasib@shoomla.az'])
      for (const path of ['/registry/products', '/registry/customers', '/registry/staff', '/registry/users', '/finance?tab=storage-lots', '/finance?tab=shipments'])
        await run(`ROLE ${email} ${path}`, path, async (p) => {
          const counts = await p.evaluate(() => {
            const vis = (e) => e.getBoundingClientRect().width > 0;
            const q = (s) => [...document.querySelectorAll(s)].filter(vis);
            return {
              url: location.pathname + location.search,
              switchesEnabled: q('main [role="switch"]').filter((e) => !e.disabled && e.getAttribute('aria-disabled') !== 'true').length,
              switchesAll: q('main [role="switch"]').length,
              sil: q('main button').filter((b) => /^Sil$/.test(b.innerText.trim())).length,
              xDelete: q('main button[aria-label$="— sil"]').length,
              rows: q('main tbody tr').length,
            };
          });
          show(`ROLE ${email} ${path}`, counts);
          if (counts.switchesEnabled) {
            await p.locator('main [role="switch"]:visible:not([disabled])').first().click();
            await wait(p, 700);
            show(`ROLE ${email} ${path} switch click`, { dialog: await p.locator('[role="dialog"]').count() });
          }
          const firstRow = p.locator('main tbody tr button:visible').first();
          if (path.includes('customers') && (await firstRow.count())) {
            await firstRow.click();
            await wait(p, 900);
            show(`ROLE ${email} detail buttons`, await p.locator('[role="dialog"] button:visible').allInnerTexts());
          }
        }, email);
} finally {
  await browser.close();
}
