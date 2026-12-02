// Phase OA slice OA6 (owner Q585 b, 2026-11-30; docs/inventory/drafts/oa-small-slices.md «OA6», rows S6-1 .. S6-15):
// the stock line carries the material's own store category (`category`, BR-56), so the «İnventar · Gübrə-dərman ·
// Ting» cards filter for every role that reads the stock, the Operator too (its catalogue read is 403). The line's
// category wins; the catalogue join stays the fallback for a backend without the field.
import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

type StockDto = ApiSchemas['StockLineResponseDTO'];
type Category = 'INVENTORY' | 'AGROCHEMICAL' | 'SEEDLING';

const stockDto = (patch: Partial<StockDto> & { category?: Category }) => ({
  materialId: 'mat-f1-topaz',
  name: 'Topaz 100 EC',
  systemKey: null,
  unitId: 'unit-litre',
  active: true,
  inStockMilli: 7_500,
  unusableMilli: 0,
  minQuantityMilli: null,
  belowMinimum: false,
  unpricedBatchCount: 0,
  hasBatches: true,
  ...patch,
});
const pageOf = (data: unknown[]) =>
  HttpResponse.json({
    data,
    meta: { page: 1, limit: 100, total: data.length, totalCapped: false },
  });
const serveStock = (rows: unknown[]) =>
  server.use(http.get(`${v1}/materials/stock`, () => pageOf(rows)));
const forbidCatalog = () =>
  server.use(
    http.get(`${v1}/materials/catalog`, () =>
      HttpResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Forbidden', requestId: 'r' } },
        { status: 403 },
      ),
    ),
  );

async function openStock(email: string) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByRole('textbox', { name: t('materials.stock.searchLabel') });
  await screen.findByRole('heading', { name: t('materials.stock.states.IN_STOCK.label') });
  return view;
}
const inStock = () =>
  within(
    screen
      .getByRole('heading', { name: t('materials.stock.states.IN_STOCK.label') })
      .closest('section')!,
  );
const card = (category: Category) =>
  screen.getByRole('button', {
    name: new RegExp(t(`materials.stock.categories.${category}.label`)),
  });
const listed = (name: RegExp) => inStock().queryByRole('button', { name }) !== null;

const TOPAZ = /^Topaz 100 EC/;
/** The base material «Parsinka» (TRELLIS_POST, İnventar) has f1 batches; «Əlcək» has none. */
const POST = /^Parsinka/;
const SEEDLING = /^Alma tingi/;

describe('OA6: the cards filter by the stock line category (Q585 b)', () => {
  test('S6-1 .. S6-3: the Operator (catalogue 403) filters by every card', async () => {
    const { user } = await openStock('operator@shoomla.az');
    expect(listed(TOPAZ)).toBe(true);
    await user.click(card('AGROCHEMICAL'));
    expect([listed(TOPAZ), listed(POST), listed(SEEDLING)]).toEqual([true, false, false]);
    await user.click(card('INVENTORY'));
    expect([listed(TOPAZ), listed(POST), listed(SEEDLING)]).toEqual([false, true, false]);
    await user.click(card('SEEDLING'));
    expect([listed(TOPAZ), listed(POST), listed(SEEDLING)]).toEqual([false, false, true]);
  });

  test('S6-4: the Sahib (catalogue reader) filters as before', async () => {
    const { user } = await openStock('sahib@shoomla.az');
    await user.click(card('AGROCHEMICAL'));
    expect([listed(TOPAZ), listed(POST), listed(SEEDLING)]).toEqual([true, false, false]);
    await user.click(card('INVENTORY'));
    expect([listed(TOPAZ), listed(POST), listed(SEEDLING)]).toEqual([false, true, false]);
  });

  test('S6-5: a line category with no catalogue (403) puts the row under its card', async () => {
    serveStock([
      stockDto({ materialId: 'mat-oa6-sol', name: 'OA6 Məhlul', category: 'AGROCHEMICAL' }),
      stockDto({ materialId: 'mat-oa6-box', name: 'OA6 Qutu', category: 'INVENTORY' }),
    ]);
    forbidCatalog();
    const { user } = await openStock('sahib@shoomla.az');
    await user.click(card('AGROCHEMICAL'));
    expect([listed(/^OA6 Məhlul/), listed(/^OA6 Qutu/)]).toEqual([true, false]);
    await user.click(card('INVENTORY'));
    expect([listed(/^OA6 Məhlul/), listed(/^OA6 Qutu/)]).toEqual([false, true]);
  });

  test('S6-6: the line category wins over the catalogue row', async () => {
    // Topaz is a preparation in the f1 catalogue; the line says İnventar.
    serveStock([stockDto({ category: 'INVENTORY' })]);
    const { user } = await openStock('sahib@shoomla.az');
    await user.click(card('INVENTORY'));
    expect(listed(TOPAZ)).toBe(true);
    await user.click(card('AGROCHEMICAL'));
    expect(listed(TOPAZ)).toBe(false);
  });

  test('S6-7: without the line category the catalogue join decides', async () => {
    serveStock([stockDto({})]);
    const { user } = await openStock('sahib@shoomla.az');
    await user.click(card('AGROCHEMICAL'));
    expect(listed(TOPAZ)).toBe(true);
    await user.click(card('INVENTORY'));
    expect(listed(TOPAZ)).toBe(false);
  });

  // Gate BG5 G-5: a null category is no category (the catalogue decides), not a failed Anbar tab.
  test('S6-7b (G-5): a line category null reads as none: the catalogue join decides, the tab renders', async () => {
    serveStock([{ ...stockDto({}), category: null }]);
    const { user } = await openStock('sahib@shoomla.az');
    await user.click(card('AGROCHEMICAL'));
    expect(listed(TOPAZ)).toBe(true);
    expect(screen.queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
  });

  test('S6-8: no line category and no catalogue: «Hamısı» only', async () => {
    serveStock([stockDto({})]);
    forbidCatalog();
    const { user } = await openStock('sahib@shoomla.az');
    expect(listed(TOPAZ)).toBe(true);
    for (const category of ['AGROCHEMICAL', 'INVENTORY', 'SEEDLING'] as const) {
      await user.click(card(category));
      expect(listed(TOPAZ)).toBe(false);
    }
  });

  test('S6-10: an unknown category value fails the read (error state), no guess', async () => {
    serveStock([{ ...stockDto({}), category: 'TOOLS' }]);
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: 'f1' });
    renderApp(MODULE_PATHS.materials);
    expect(await screen.findByRole('button', { name: t('common.actions.retry') })).toBeVisible();
  });

  test('S6-12: en, the Operator: the English cards filter the same rows', async () => {
    await i18n.changeLanguage('en');
    try {
      const { user } = await openStock('operator@shoomla.az');
      await user.click(card('AGROCHEMICAL'));
      expect([listed(TOPAZ), listed(/^Trellis post/)]).toEqual([true, false]);
      await user.click(card('INVENTORY'));
      expect([listed(TOPAZ), listed(/^Trellis post/)]).toEqual([false, true]);
    } finally {
      await i18n.changeLanguage('az');
    }
  });
});

describe('OA6: the mock sends the line category (S6-9)', () => {
  const userId = (email: string) => USERS.find((item) => item.email === email)!.id;
  async function rowsOf(email: string) {
    const response = await fetch(`${v1}/materials/stock?farmId=f1&limit=100`, {
      headers: { Authorization: `Bearer ${issueSession(userId(email)).accessToken}` },
    });
    return ((await response.json()) as { data: Record<string, unknown>[] }).data;
  }

  test('every row carries its category, the Operator too', async () => {
    for (const email of ['sahib@shoomla.az', 'operator@shoomla.az']) {
      const rows = await rowsOf(email);
      expect(rows.find((row) => row.materialId === 'mat-f1-topaz')).toMatchObject({
        category: 'AGROCHEMICAL',
      });
      expect(rows.find((row) => row.materialId === 'mat-f1-seedling')).toMatchObject({
        category: 'SEEDLING',
      });
      expect(rows.find((row) => row.materialId === 'mat-f1-post')).toMatchObject({
        category: 'INVENTORY',
      });
    }
  });
});
