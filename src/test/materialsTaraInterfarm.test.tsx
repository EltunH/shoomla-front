import { act, screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import i18n from 'i18next';
import { delay, http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 B11e2b (audit M-02, AN-90): the «Bağlararası köçürmə» block of the Tara tab and its «Qaytar» receipt (inventory
// docs/inventory/materials-tara-interfarm.md B-1 .. B-17, map wiki/prototype/Materials Tara Logic.md §7,
// P:3021-3047, P:11469-11479, P:11674-11680, P:11774). Mock seed: TA-012 Plastik yeşik Quba → Şamaxı 10, TA-013 Bim
// Şamaxı → Quba 55, TA-033 / TA-034 yeşik 2 out and back.
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();
// LT (owner 2026-12-20): the tara intro moved into the journal «i»; its title marks the view.
const TARA_JOURNAL = 'Qəbz jurnalı';
const TITLE = 'Bağlararası köçürmə';

async function openTara(email = 'sahib@shoomla.az', farm?: string) {
  signInAs(email);
  if (farm) useFarmScopeStore.getState().select(farm);
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(/^Yararsız kimi işarələnməyən material sistemdə mövcud görünür/);
  await view.user.click(screen.getByRole('button', { name: 'Tara' }));
  await screen.findByRole('heading', { name: TARA_JOURNAL });
  return view;
}
/** The text nodes of an element joined by spaces (the row parts are separate elements). */
function words(element: Element) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const parts: string[] = [];
  while (walker.nextNode()) parts.push(walker.currentNode.textContent ?? '');
  return plain(parts.join(' '));
}
const block = async () =>
  within((await screen.findByRole('heading', { name: TITLE })).closest('section')!);
/** Every heading and row of the block as plain text. */
const rows = async () =>
  [...(await block()).getAllByRole('listitem'), ...(await block()).queryAllByRole('heading')]
    .toSorted((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
    .map(words);
async function openReturn(user: UserEvent, name: string) {
  const row = (await block()).getByText(name).closest('li')!;
  await user.click(within(row).getByRole('button', { name: 'Qaytar' }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Tara qəbzi' }));
  await dialog.findByRole('combobox', { name: /^Tara növü/ });
  return dialog;
}
type Form = Awaited<ReturnType<typeof openReturn>>;
const qty = (form: Form) => form.getByRole('spinbutton', { name: /^Say/ });
const save = (form: Form) => form.getByRole('button', { name: 'Qəbzi yaz' });

test('B-1, B-6: Quba Bağı: the in and out lists; «Qaytar» opens the kocur receipt prefilled', async () => {
  const { user } = await openTara();
  expect(await rows()).toEqual([
    TITLE,
    'BAŞQA BAĞDAN KÖÇÜRÜLÜB — BİZDƏDİR',
    'Bim Şamaxı Bağı-dan köçürülüb 55 əd Qaytar',
    'BİZİM TARA BAŞQA BAĞDADIR',
    'Plastik yeşik Şamaxı Bağı-a köçürülüb 10 əd',
  ]);
  expect((await block()).queryByText(t('common.soon'))).toBeNull();
  const form = await openReturn(user, 'Bim');
  expect(form.getByRole('combobox', { name: 'Qəbz növü' })).toHaveValue('kocur');
  expect(form.getByRole('combobox', { name: /^Tara növü/ })).toHaveValue('tt-f1-bim');
  expect(qty(form)).toHaveValue(55);
  expect(form.getByRole('combobox', { name: /^Haradan/ })).toHaveValue('Quba Bağı');
  expect(form.getByRole('combobox', { name: /^Hara\b/ })).toHaveValue('Şamaxı Bağı');
  expect(form.getByRole('textbox', { name: /^Qeyd/ })).toHaveValue(
    'Qaytarma — Şamaxı Bağı-dan köçürülmüş tara',
  );
  await waitFor(() => expect(save(form)).toBeEnabled());
});

test('B-7, B-10: a double click writes one return with typeIdTo and ret; the pair leaves both farms', async () => {
  const bodies: unknown[] = [];
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'POST' && request.url.endsWith('/v1/tara-moves/transfers'))
      void request
        .clone()
        .json()
        .then((body) => bodies.push(body));
  });
  const { user } = await openTara();
  const form = await openReturn(user, 'Bim');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.dblClick(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(bodies).toHaveLength(1);
  // BW8h6: the owner type as `toTypeId`; the return flag is the backend's (BR-55 `ret`), never sent.
  expect(bodies[0]).toMatchObject({ toFarmId: 'f2', toTypeId: 'tt-f2-bim' });
  expect(bodies[0]).not.toHaveProperty('ret');
  expect(db.taraMoves.find((move) => move.id === 'TA-035')).toMatchObject({
    kind: 'kocur',
    typeId: 'tt-f1-bim',
    typeIdTo: 'tt-f2-bim',
    ret: true,
    note: 'Qaytarma — Şamaxı Bağı-dan köçürülmüş tara',
  });
  await waitFor(async () =>
    expect(await rows()).toEqual([
      TITLE,
      'BİZİM TARA BAŞQA BAĞDADIR',
      'Plastik yeşik Şamaxı Bağı-a köçürülüb 10 əd',
    ]),
  );
  server.events.removeAllListeners();
});

test('B-2: Şamaxı Bağı: the yeşik held there with «Qaytar», the Bim at Quba out', async () => {
  await openTara('sahib@shoomla.az', 'f2');
  expect(await rows()).toEqual([
    TITLE,
    'BAŞQA BAĞDAN KÖÇÜRÜLÜB — BİZDƏDİR',
    'Plastik yeşik Quba Bağı-dan köçürülüb 10 əd Qaytar',
    'BİZİM TARA BAŞQA BAĞDADIR',
    'Bim Quba Bağı-a köçürülüb 55 əd',
  ]);
});

test('B-3: a farm without a pair has no block', async () => {
  await openTara('yeni@shoomla.az');
  // The types table answers after the block's read would.
  await screen.findByText(t('materials.tara.types.none'));
  expect(screen.queryByRole('heading', { name: TITLE })).toBeNull();
});

test('B-4: «Bütün bağlar»: every held pair, no «Qaytar», no out list', async () => {
  await openTara('sahib@shoomla.az', ALL_FARMS);
  expect(await rows()).toEqual([
    TITLE,
    'BAŞQA BAĞDAN KÖÇÜRÜLÜB — BİZDƏDİR',
    'Plastik yeşik Quba Bağı-dan köçürülüb 10 əd',
    'Bim Şamaxı Bağı-dan köçürülüb 55 əd',
  ]);
});

test('B-5: a role that reads materials (Mühasib) sees the rows without «Qaytar»', async () => {
  await openTara('muhasib@shoomla.az', 'f1');
  expect(await rows()).toContain('Bim Şamaxı Bağı-dan köçürülüb 55 əd');
  expect((await block()).queryByRole('button', { name: 'Qaytar' })).toBeNull();
});

test('B-8, B-9: a decimal net held below its balance returns qR, then stays without «Qaytar»', async () => {
  db.taraTypes = [
    ...db.taraTypes,
    {
      id: 'tt-f2-pallet',
      farmId: 'f2',
      name: 'Taxta palet',
      unit: 'ədəd',
      price: 1500,
      note: '',
      lifeYears: 5,
      active: true,
    },
  ];
  const base = { depozit: null, who: 'Elçin Şəfa', createdAt: '2026-10-02T09:00:00' };
  db.taraMoves = [
    ...db.taraMoves,
    {
      ...base,
      id: 'TA-035',
      kind: 'kocur',
      typeId: 'tt-f1-pallet',
      typeIdTo: 'tt-f2-pallet',
      qtyMilli: 3500,
      date: '2026-10-02',
      from: 'f:f1',
      to: 'f:f2',
      note: '',
    },
    {
      ...base,
      id: 'TA-036',
      kind: 'itki',
      typeId: 'tt-f2-pallet',
      qtyMilli: 2000,
      date: '2026-10-02',
      from: 'f:f2',
      to: null,
      note: 'Sındı',
    },
  ];
  const { user } = await openTara('sahib@shoomla.az', 'f2');
  expect(await rows()).toContain('Taxta palet Quba Bağı-dan köçürülüb 3.5 əd Qaytar');
  const form = await openReturn(user, 'Taxta palet');
  expect(qty(form)).toHaveValue(1.5);
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-037 yazıldı')).toBeVisible();
  await waitFor(async () =>
    expect(await rows()).toContain('Taxta palet Quba Bağı-dan köçürülüb 2 əd'),
  );
});

test('B-11: a type change clears typeIdTo / ret: the receipt is a «Köçürmə» with the note kept', async () => {
  const { user } = await openTara();
  const form = await openReturn(user, 'Bim');
  const type = form.getByRole('combobox', { name: /^Tara növü/ });
  await user.selectOptions(type, 'tt-f1-box');
  await user.selectOptions(type, 'tt-f1-bim');
  await user.clear(qty(form));
  await user.type(qty(form), '5');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  const move = db.taraMoves.find((item) => item.id === 'TA-035');
  expect(move).toMatchObject({ kind: 'kocur', note: 'Qaytarma — Şamaxı Bağı-dan köçürülmüş tara' });
  expect(move?.ret).toBeFalsy();
  await waitFor(async () =>
    expect(await rows()).toContain('Bim Şamaxı Bağı-dan köçürülüb 50 əd Qaytar'),
  );
});

test('B-15: a failed read shows the error in the block with a retry', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/tara/transfers`, async () => {
      await delay(10);
      return HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 });
    }),
  );
  await openTara();
  expect(await (await block()).findByRole('button', { name: /Yenidən/ })).toBeVisible();
});

test('B-17: English strings', async () => {
  await act(() => i18n.changeLanguage('en'));
  try {
    signInAs('sahib@shoomla.az');
    const view = renderApp(MODULE_PATHS.materials);
    await screen.findByText(/^Material not marked as unusable still shows as available/);
    await view.user.click(screen.getByRole('button', { name: 'Containers' }));
    const section = within(
      (
        await screen.findByRole('heading', { name: t('materials.tara.blocks.transfer.title') })
      ).closest('section')!,
    );
    expect(await section.findByText(t('materials.tara.transfer.inTitle'))).toBeVisible();
    expect(
      section.getByText(t('materials.tara.transfer.from', { farm: 'Şamaxı Bağı' })),
    ).toBeVisible();
    expect(
      section.getByRole('button', { name: t('materials.tara.transfer.return') }),
    ).toBeVisible();
    expect(t('materials.tara.transfer.return')).toBe('Return');
  } finally {
    await act(() => i18n.changeLanguage('az'));
  }
});

test('R-1: tara figures print raw with a dot (P:11476-11587): the journal «1.5 əd», the balance place «6.5 ədəd»', async () => {
  const base = { depozit: null, who: 'Elçin Şəfa', createdAt: '2026-10-02T09:00:00', note: '' };
  db.taraMoves = [
    ...db.taraMoves,
    {
      ...base,
      id: 'TA-035',
      kind: 'gonder',
      typeId: 'tt-f1-box',
      qtyMilli: 1500,
      date: '2026-10-02',
      from: 'f:f1',
      to: 'p:Aaf Meyvə MMC',
    },
  ];
  await openTara();
  const journal = within(
    (await screen.findByRole('heading', { name: 'Qəbz jurnalı' })).closest('section')!,
  );
  const row = (await journal.findByText('TA-035')).closest('tr')!;
  expect(words(row)).toContain('1.5 əd');
  const balance = within(
    (await screen.findByRole('heading', { name: /Balans/ })).closest('section')!,
  );
  // 5 Bim + 1.5 yeşik.
  expect(words(balance.getByRole('button', { name: /^Aaf Meyvə MMC/ }))).toContain('6.5 ədəd');
});

test('G-1 a: «Qaytar» of an off holder type keeps and saves that type (P:11446 `_ttOfF`, P:11674)', async () => {
  db.taraTypes = db.taraTypes.map((type) =>
    type.id === 'tt-f2-box' ? { ...type, active: false } : type,
  );
  const { user } = await openTara('sahib@shoomla.az', 'f2');
  const form = await openReturn(user, 'Plastik yeşik');
  const type = form.getByRole('combobox', { name: /^Tara növü/ });
  await waitFor(() => expect(save(form)).toBeEnabled());
  expect(type).toHaveValue('tt-f2-box');
  expect(within(type).getByRole('option', { selected: true })).toHaveTextContent('Plastik yeşik');
  expect(qty(form)).toHaveValue(10);
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(db.taraMoves.find((move) => move.id === 'TA-035')).toMatchObject({
    typeId: 'tt-f2-box',
    typeIdTo: 'tt-f1-box',
    ret: true,
  });
  await waitFor(async () =>
    expect(await rows()).not.toContain('Plastik yeşik Quba Bağı-dan köçürülüb 10 əd Qaytar'),
  );
});

test('G-1 b: a derived type switch (another «Haradan» farm) clears the «Qaytar» link like a picked type (P:11774)', async () => {
  const bodies: unknown[] = [];
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'POST' && request.url.endsWith('/v1/tara-moves/transfers'))
      void request
        .clone()
        .json()
        .then((body) => bodies.push(body));
  });
  const { user } = await openTara('sahib@shoomla.az', 'f2');
  const form = await openReturn(user, 'Plastik yeşik');
  await user.click(form.getByRole('combobox', { name: /^Haradan/ }));
  await user.click(await screen.findByRole('option', { name: 'Quba Bağı' }));
  await waitFor(() =>
    expect(form.getByRole('combobox', { name: /^Tara növü/ })).toHaveValue('tt-f1-box'),
  );
  await user.click(form.getByRole('combobox', { name: /^Hara\b/ }));
  await user.click(await screen.findByRole('option', { name: 'Şamaxı Bağı' }));
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  const move = db.taraMoves.find((item) => item.id === 'TA-035');
  expect(move).toMatchObject({ typeId: 'tt-f1-box', from: 'f:f1', to: 'f:f2' });
  expect(move?.ret).toBeFalsy();
  expect(bodies[0]).not.toHaveProperty('toTypeId');
  expect(bodies[0]).not.toHaveProperty('ret');
  server.events.removeAllListeners();
});

test('G-2: with a pair but no balance place the empty card comes before the block (P:3015 before P:3021)', async () => {
  db.taraMoves = [
    {
      id: 'TA-001',
      kind: 'kocur',
      typeId: 'tt-f2-box',
      typeIdTo: 'tt-f1-box',
      qtyMilli: 3000,
      date: '2026-10-01',
      from: 'f:f2',
      to: 'f:f1',
      depozit: null,
      note: '',
      who: 'Elçin Şəfa',
      createdAt: '2026-10-01T09:00:00',
    },
    {
      id: 'TA-002',
      kind: 'itki',
      typeId: 'tt-f1-box',
      qtyMilli: 3000,
      date: '2026-10-02',
      from: 'f:f1',
      to: null,
      depozit: null,
      note: 'Sındı',
      who: 'Elçin Şəfa',
      createdAt: '2026-10-02T09:00:00',
    },
  ];
  await openTara();
  const card = await screen.findByText(t('materials.tara.empty.title'));
  const heading = await screen.findByRole('heading', { name: TITLE });
  expect(card.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

test('G-9: an off holder type keeps the return over a kind change through alış and back (P:11620)', async () => {
  db.taraTypes = db.taraTypes.map((type) =>
    type.id === 'tt-f2-box' ? { ...type, active: false } : type,
  );
  const { user } = await openTara('sahib@shoomla.az', 'f2');
  const form = await openReturn(user, 'Plastik yeşik');
  const kind = form.getByRole('combobox', { name: 'Qəbz növü' });
  await user.selectOptions(kind, 'alis');
  await waitFor(() =>
    expect(form.getByRole('combobox', { name: /^Tara növü/ })).toHaveValue('tt-f2-box'),
  );
  await user.selectOptions(kind, 'kocur');
  // The kind change empties «Hara» (P:11620): pick the owner farm again.
  await user.click(form.getByRole('combobox', { name: /^Hara\b/ }));
  await user.click(await screen.findByRole('option', { name: 'Quba Bağı' }));
  await waitFor(() => expect(save(form)).toBeEnabled());
  expect(form.getByRole('combobox', { name: /^Tara növü/ })).toHaveValue('tt-f2-box');
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(db.taraMoves.find((move) => move.id === 'TA-035')).toMatchObject({
    typeId: 'tt-f2-box',
    typeIdTo: 'tt-f1-box',
    ret: true,
  });
});
