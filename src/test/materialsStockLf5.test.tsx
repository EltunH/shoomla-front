import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import { createSessionBridge } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { materialsApi } from '@/features/materials/api/materialsApi';
import { page } from '@/mocks/respond';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// Group LF, slice LF5 (audit M-10, M-11, M-17; docs/inventory/drafts/materials-stock-leftovers-lf5.md). Owner answers
// built on their «Tövsiyəm» line: Q398 b (the search chip «N qeyd» and the search-time group counts come from the
// backend, AN-78 / AN-80; none until then; gate BG5 G-1 rebuilt it from a), Q399 a (a material that has had a batch stays
// in «Anbarda» at 0 with «Sayım», no spent batch under it; P:10282, P:10301-10302). M-17: the bulk-price meta is the
// record's place the backend sends (owner answer docs/OWNER_QUESTIONS_2026-11-03.md:446, AN-277).

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();

async function openStock(selection = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(MODULE_PATHS.materials);
  // The stock blocks are in (the foot note names the orchard's own term: Şamaxı «Parsel»).
  await screen.findByRole('textbox', { name: t('materials.stock.searchLabel') });
  await screen.findByRole('heading', { name: t('materials.stock.states.IN_STOCK.label') });
  const search = screen.getByRole('textbox', { name: t('materials.stock.searchLabel') });
  return { ...rendered, search };
}

const chip = () => document.querySelector<HTMLElement>('[data-testid="stock-search-count"]');
/** Every shown group: its count text and the «{n} yer» of its rows. */
const shownGroups = () =>
  [...document.querySelectorAll('section')]
    .filter((section) => section.querySelector('h2'))
    .map((section) => {
      const head = section.querySelector('h2')!.closest('div')!.parentElement!;
      const count = [...head.querySelectorAll('span')].find((span) =>
        /^\d+ qeyd$/.test(plain(span.textContent)),
      );
      const places = [...section.querySelectorAll('span')]
        .map((span) => /^(\d+) yer$/.exec(plain(span.textContent))?.[1])
        .filter((value) => value !== undefined)
        .map(Number);
      return {
        label: plain(section.querySelector('h2')!.textContent),
        count: count ? plain(count.textContent) : null,
        places,
      };
    });

// Gate BG5 G-1: the accepted answer is Q398 b (blank «Cavab:», Default b, Tövsiyəm b; open-2026-11-23.md:813-835): the
// search counts come from the backend (AN-78, AN-80), no chip and no search-time head count until then.
describe('search chip and group counts (Q398 b)', () => {
  test('S-1 S-2 S-3 (b): «parsinka» shows the matching rows, no chip, no head count from the shown lines', async () => {
    const { user, search } = await openStock();
    await user.type(search, 'parsinka');
    await waitFor(() => expect(shownGroups().length).toBeGreaterThan(0));
    expect(screen.getAllByRole('button', { name: /^Parsinka/ }).length).toBeGreaterThan(0);
    expect(chip()).toBeNull();
    for (const group of shownGroups()) expect(group.count).toBeNull();
  });

  test('S-4 (b, Q613 default): no hit shows no chip, no group and the no-match text', async () => {
    const { user, search } = await openStock();
    await user.type(search, 'zzz');
    expect(await screen.findByText(t('materials.stock.noMatch'))).toBeVisible();
    expect(shownGroups()).toEqual([]);
    expect(chip()).toBeNull();
  });

  test('S-5: only spaces is no query: no chip, no «Təmizlə», the summary counts (P:10226)', async () => {
    const { user, search } = await openStock();
    await user.type(search, '   ');
    expect(chip()).toBeNull();
    expect(
      screen.queryByRole('button', { name: t('common.actions.clear') }),
    ).not.toBeInTheDocument();
    expect(shownGroups().every((group) => group.count !== null)).toBe(true);
  });

  test('S-7 (AN-277): a place search «anbarı» finds the store records by the batch place', async () => {
    const { user, search } = await openStock();
    await user.type(search, 'anbarı');
    await waitFor(() =>
      expect(shownGroups().map((group) => group.label)).toContain(
        t('materials.stock.states.IN_STOCK.label'),
      ),
    );
    expect(chip()).toBeNull();
  });
});

describe('«Anbarda» at 0 (Q399 a)', () => {
  test('mock rule Z-3 (AN-276): a stock row says whether the material has had a batch', async () => {
    signInAs('sahib@shoomla.az');
    configureApiAuth(createSessionBridge(() => undefined));
    const rows = await materialsApi.stock('f2');
    // BW8h1: the DTO names a base material by its `systemKey`; `hasBatches` is the BR-56 extra.
    expect(rows.find((row) => row.systemKey === 'ANCHOR')).toMatchObject({
      inStockMilli: 0,
      hasBatches: true,
    });
    expect(rows.find((row) => row.systemKey === 'CABLE')).toMatchObject({ hasBatches: false });
  });

  test('Z-1 Z-2: Şamaxı «Anker» at 0 with «Sayım», no «Transfer», no line; a never-stocked one is not listed', async () => {
    const { user } = await openStock('f2');
    const stock = within(
      screen
        .getByRole('heading', { name: t('materials.stock.states.IN_STOCK.label') })
        .closest('section')!,
    );
    const anker = stock.getByRole('button', { name: /^Anker/ });
    const row = anker.parentElement!;
    expect(plain(row.textContent)).toMatch(/^Anker0 yer.*0 əd$/);
    expect(within(row).getByRole('button', { name: t('materials.stock.count') })).toBeVisible();
    expect(within(row).queryByRole('button', { name: t('materials.stock.transfer') })).toBeNull();
    // Topaz has stock: its row keeps «Transfer».
    const topaz = stock.getByRole('button', { name: /^Topaz 100 EC/ }).parentElement!;
    expect(
      within(topaz).getByRole('button', { name: t('materials.stock.transfer') }),
    ).toBeVisible();
    expect(stock.queryByRole('button', { name: /^Tros/ })).toBeNull();
    await user.click(anker);
    expect(anker).toHaveAttribute('aria-expanded', 'true');
    expect(row.nextElementSibling).toBeNull();
  });
});

describe('bulk price meta (M-17, AN-277)', () => {
  test('K-1: a store batch place is «{bağ} anbarı» (mock)', async () => {
    const { user } = await openStock();
    await user.click(screen.getByRole('button', { name: t('materials.stock.bulkPriceButton') }));
    const dialog = within(
      await screen.findByRole('dialog', { name: t('materials.bulkPrice.title') }),
    );
    await dialog.findAllByRole('listitem');
    const metas = dialog
      .getAllByRole('listitem')
      .map((item) => plain(item.querySelector('.tnum')?.textContent));
    expect(metas.every((meta) => meta.startsWith('Quba Bağı anbarı · '))).toBe(true);
  });

  test('K-1, FF-X-4: a place text the backend sends is not printed: the app builds «{bağ} anbarı»', async () => {
    signInAs('sahib@shoomla.az');
    configureApiAuth(createSessionBridge(() => undefined));
    const batches = await materialsApi.batches('f1', { unpriced: true });
    server.use(
      http.get(`${env.apiBaseUrl}/v1/materials/batches`, ({ request }) =>
        new URL(request.url).searchParams.get('unpriced') === 'true'
          ? page(
              batches.map((batch) => ({ ...batch, place: 'Nar · 1-ci kvartal' })),
              { page: 1, limit: 100, total: batches.length },
            )
          : undefined,
      ),
    );
    const { user } = await openStock();
    await user.click(screen.getByRole('button', { name: t('materials.stock.bulkPriceButton') }));
    const dialog = within(
      await screen.findByRole('dialog', { name: t('materials.bulkPrice.title') }),
    );
    await dialog.findAllByRole('listitem');
    const metas = dialog
      .getAllByRole('listitem')
      .map((item) => plain(item.querySelector('.tnum')?.textContent));
    expect(metas.length).toBe(batches.length);
    expect(metas.every((meta) => meta.startsWith('Quba Bağı anbarı · '))).toBe(true);
  });
});
