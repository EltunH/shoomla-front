/// <reference lib="dom" />
import { expect, test, type Browser } from '@playwright/test';
import {
  CATALOG_TABS,
  MODULE_PATHS,
  MODULES,
  PARTY_TABS,
  STAFF_TABS,
  systemTabsFor,
  type ModuleId,
} from '../src/shared/config/routes';
import { az, day, farmNamed, money, plain, signIn, signInApi, TAG } from './helpers';
import { newRole, newUser, remove, signInPlatform, tokenOf, type Level } from './platform';

// What each role sees on the screen, on the filled orchard of the organisation. The expected side is never the app's own
// table: the menu is held against `/auth/me`, a write button against the API's answer to the same write (403 = no button).

const FARM = 'Demo Bağı';
const f = az.finance.tabs;

/** The addresses of a module; a tab without an address is a press of its button. */
const pagesOf = (module: ModuleId, isOwner: boolean, parcel: string): [string, string?][] => {
  const path = MODULE_PATHS[module];
  const tabs = (...names: string[]) => names.map((tab): [string] => [`${path}?tab=${tab}`]);
  if (module === 'orchards') return [[path], [`${path}/${parcel}`]];
  if (module === 'fieldWork') return [[path], [path, az.fieldWork.tabs.attendance]];
  if (module === 'materials') return [[path], [path, az.materials.tabs.tara]];
  if (module === 'finance')
    return tabs(
      ...['income', 'opex', 'cash', 'cost-price'],
      ...['capex', 'shipments', 'storage-lots', 'write-offs'],
    );
  if (module === 'irrigation') return tabs('schedule', 'journal', 'lakes');
  if (module === 'machinery') return tabs('machines', 'implements', 'fuel');
  if (module === 'registry')
    return [...PARTY_TABS, ...STAFF_TABS, ...CATALOG_TABS, ...systemTabsFor(isOwner)].map(
      ({ segment }): [string] => [`${path}/${segment}`],
    );
  return [[path]];
};

/** The main write of a page: its button and the route the button ends at. */
const WRITES: Record<string, { button: string; route: string }> = {
  '/orchards': { button: 'Kvartal əlavə et', route: '/parcels' },
  '/plantings': { button: az.plantings.add, route: '/plantings' },
  '/field-work': { button: az.fieldWork.add, route: '/work-entries' },
  '/materials': { button: az.materials.purchase, route: '/purchases' },
  '/finance?tab=income': { button: f.income.action, route: '/finance/events' },
  '/finance?tab=opex': { button: f.opex.action, route: '/finance/events' },
  '/agronomy': { button: az.agronomy.add, route: '/agro-tasks' },
  '/irrigation?tab=schedule': { button: az.irrigation.plans.add, route: '/irrigation/plans' },
  '/machinery?tab=machines': { button: az.machinery.add.machines, route: '/machines' },
  '/registry/customers': { button: az.registry.form.newTitle.CUSTOMER, route: '/parties' },
  '/registry/products': { button: az.registry.catalog.primary.products, route: '/products' },
};

/** An amount with its sign, a false «0 ₼» of a hidden one too. */
const AMOUNT = /[^|]{0,60}\d[\d ]*(,\d+)? ?₼[^|]{0,20}/g;

interface Me {
  role: string;
  permissions: {
    farmId: string;
    modules: Record<ModuleId, Level>;
    toggles: { module: string; key: string }[];
  }[];
}

let farmId = '';
let parcelId = '';
const clean: (() => Promise<unknown>)[] = [];

test.beforeAll(async () => {
  const owner = await signInApi('sahib');
  farmId = (await farmNamed(owner, FARM)).id;
  const F = `farmId=${farmId}`;
  // A kvartal that carries a planting: its page has the most to show.
  const [planting] = await owner.get<{ parcelId: string }[]>(`/plantings?${F}&limit=1`);
  if (!planting) throw new Error(`«${FARM}» has no planting`);
  ({ parcelId } = planting);
  // The orchard has everything but a machine, a lake and an irrigation plan.
  const token = await tokenOf('sahib');
  const [type] = await owner.get<{ id: string }[]>(`/machine-types?${F}&limit=1`);
  for (const [path, body] of [
    [
      '/machines',
      {
        ...{ name: `BS5 Traktor ${TAG}`, machineClass: 'SELF_PROPELLED', typeId: type?.id },
        ...{ buyPrice: 4_250_000, buyYear: 2024, lifeYears: 10 },
      },
    ],
    ['/lakes', { name: `BS5 Göl ${TAG}` }],
    ['/irrigation/plans', { parcelId, everyDays: 7, hoursMilli: 2_000, startOn: day() }],
  ] as const) {
    const { id } = await owner.create(path, { farmId, ...body });
    clean.push(async () => {
      if (path === '/irrigation/plans')
        await owner.send('POST', `/irrigation/plans/${id}/end`, { farmId, reason: 'BS5 yoxlama' });
      await remove(token, `${path}/${id}?${F}${path === '/machines' ? '&reason=BS5' : ''}`);
    });
  }
});
test.afterAll(async () => {
  for (const step of clean) await step();
});

/** Walks everything the role may open, then knocks at what it may not. */
async function walk(browser: Browser, name: string, only?: { width: number }) {
  const api = await signInApi(name);
  const me = await api.get<Me>('/auth/me');
  const rights = me.permissions.find((entry) => entry.farmId === farmId);
  if (!rights) throw new Error(`${name} has no rights on «${FARM}»`);
  // No irrigation without the read of field work (owner decision 7a, BE grant-rules.ts:104).
  const open = MODULES.filter(
    (module) =>
      rights.modules[module] !== 'NONE' &&
      (module !== 'irrigation' || rights.modules.fieldWork !== 'NONE'),
  );
  const seesMoney = rights.toggles.some(
    ({ module, key }) => module === 'finance' && key === 'SEE_MONEY',
  );

  const ui = await signIn(browser, name, farmId);
  const { page } = ui;
  if (only) await page.setViewportSize({ width: only.width, height: 844 });
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text().slice(0, 300));
  });
  const main = page.locator('main');
  const amounts: string[] = [];
  /** Everything a page must hold, whoever looks. */
  const look = async (where: string) => {
    await expect.soft(page.getByText(az.common.states.errorTitle), where).toHaveCount(0);
    expect.soft(ui.problems.splice(0), where).toEqual([]);
    expect.soft(errors.splice(0), where).toEqual([]);
    const wide = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      window.innerWidth,
    ]);
    expect.soft(wide[0], `${where} is wider than the window`).toBeLessThanOrEqual(wide[1] ?? 0);
    const text = await page.locator('body').innerText();
    const typed = await page
      .locator('input')
      .evaluateAll((list) => list.map((input) => (input as HTMLInputElement).value));
    for (const found of plain([text.replaceAll('\n', '|'), ...typed].join('|')).match(AMOUNT) ?? [])
      amounts.push(`${where}: ${found}`);
  };

  if (!only) {
    await ui.open(MODULE_PATHS[open[0] ?? 'dashboard']);
    const menu = page.getByRole('navigation', { name: az.shell.mainNav });
    await menu.getByRole('link').first().waitFor();
    const links = await menu
      .getByRole('link')
      .evaluateAll((list) => list.map((link) => link.getAttribute('href') ?? ''));
    expect
      .soft(links.filter((href) => !/^\/registry\/./.test(href)).sort(), 'the menu')
      .toEqual(open.map((module) => MODULE_PATHS[module]).sort());
  }

  for (const module of open)
    for (const [path, tab] of pagesOf(module, me.role === 'OWNER', parcelId)) {
      const where = tab ? `${path} «${tab}»` : path;
      await test.step(where, async () => {
        await ui.open(path);
        if (tab) {
          await main.getByRole('button', { name: tab, exact: true }).click();
          await page.waitForLoadState('networkidle');
        }
        expect.soft(new URL(page.url()).pathname, where).toBe(path.split('?')[0]);
        await look(where);
        const write = tab ? undefined : WRITES[path];
        if (write && !only) {
          // A key no body knows: the guard answers 403 before the body is read, an allowed write ends at 422 unwritten.
          const [status] = await api.why(write.route, { farmId, bs5: true });
          expect.soft([403, 422], `${write.route} ${String(status)}`).toContain(status);
          await expect
            .soft(
              main.getByRole('button', { name: write.button, exact: true }),
              `«${write.button}» on ${where}, the API says ${String(status)}`,
            )
            .toHaveCount(status === 403 ? 0 : 1);
        }
        // The first record's own page or drawer.
        const detail = main.getByRole('button', { name: /ətraflı bax$/i }).first();
        if (await detail.isVisible()) {
          await detail.click();
          await page.waitForTimeout(400);
          await page.waitForLoadState('networkidle');
          await look(`${where}, a record`);
        }
      });
    }

  if (!only)
    for (const module of MODULES.filter((item) => !open.includes(item))) {
      await ui.open(MODULE_PATHS[module]);
      await expect.soft(page.getByText(az.shell.moduleDenied).first(), module).toBeVisible();
      expect.soft(new URL(page.url()).pathname, module).not.toBe(MODULE_PATHS[module]);
      expect.soft(ui.problems.splice(0), `${module}, closed`).toEqual([]);
    }

  // The dashboard on a phone.
  if (!only && open.includes('dashboard')) {
    await page.setViewportSize({ width: 390, height: 844 });
    await ui.open('/');
    await look('the dashboard at 390');
  }
  if (seesMoney) expect.soft(amounts.length, 'a reader of money sees some').toBeGreaterThan(0);
  else {
    // Known: the day wages of a job reach every reader of field work but the Agronomist (BE money-visibility.helper.ts,
    // `seesDayWages`, OQ2 §55.4). Exactly those figures are let through, on that page alone.
    const jobs = open.includes('fieldWork')
      ? await api.list<object>(`/work-entries?farmId=${farmId}`)
      : [];
    const wages = new Set(
      [...JSON.stringify(jobs).matchAll(/"(?:wageTotal|wageShare|rate|total)":(\d+)/g)].map(
        ([, qepik]) => money(Number(qepik)),
      ),
    );
    const isDayWage = (line: string) =>
      line.startsWith('/field-work') &&
      (line.match(/\d[\d ]*(,\d+)? ₼/g) ?? []).every((figure) => wages.has(figure));
    const left = amounts.filter((line) => me.role === 'AGRONOMIST' || !isDayWage(line));
    expect.soft(left, 'amounts shown without the money right').toEqual([]);
  }
  await page.context().close();
}

for (const name of ['sahib', 'muhasib', 'menecer', 'aqronom', 'operator', 'baxis'])
  test(`role ${name}: menu, pages, buttons`, async ({ browser }) => {
    await walk(browser, name);
  });

test('phone: no page of the Owner is wider than 390', async ({ browser }) => {
  await walk(browser, 'sahib', { width: 390 });
});

const everywhere = (level: Level): Record<string, Level> =>
  Object.fromEntries(MODULES.filter((module) => module !== 'audit').map((key) => [key, level]));
for (const [key, title, levels] of [
  ['bs5pulsuz', 'reads everything, sees no money', everywhere('VIEW')],
  [
    'bs5qarisiq',
    'levels mixed',
    {
      ...everywhere('NONE'),
      ...{ orchards: 'VIEW', materials: 'VIEW', agronomy: 'VIEW', registry: 'VIEW' },
      ...{ irrigation: 'VIEW', alerts: 'VIEW' },
    },
  ],
] as [string, string, Record<string, Level>][])
  test(`custom role: ${title}`, async ({ browser }) => {
    const owner = await signInApi('sahib');
    const undo: (() => Promise<unknown>)[] = [];
    try {
      const role = await newRole(owner, farmId, `${key} ${TAG}`, levels);
      undo.push(async () => remove(await tokenOf('sahib'), `/custom-roles/${role.id}`));
      const user = await newUser(owner, await signInPlatform(), key, role.role, role.id);
      undo.unshift(user.off, async () => {
        // A role in use is not deleted.
        const { updatedAt } = await owner.get<{ updatedAt: string }>(`/users/${user.id}`);
        await owner.send('PATCH', `/users/${user.id}`, {
          ...{ updatedAt, role: 'VIEWER', customRoleId: null },
        });
      });
      await walk(browser, user.key);
    } finally {
      for (const step of undo) await step();
    }
  });
