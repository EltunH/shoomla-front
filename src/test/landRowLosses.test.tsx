import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 B16c (docs/inventory/drafts/land-row-detail-b16c.md, maps wiki/prototype/Land Row Detail Logic.md §3, §5 and
// Plantings Loss Replant Logic.md §1): the lower half of the row card «Cərgə N»: the loss lines with «Yenidən əkin» and
// the void (AN-188 `losses`), and the row share of the kvartal's field materials (AN-189). Seed: f1k1 84 rows × 210 m,
// Fuji e2 rows 60-75 with an open loss «150 @ 60-62» (free place), Rozblov e3 row 10 with an open loss of 20 whose rows
// are full (replant blocked); f1k1 field records Məftil 8 400 m and Tros 1 200 m over the whole kvartal, Gripler
// 2 400 rows 1-85 and Anker 120 rows 1-90 (their own ranges); f1k2 has no field record. f4k1 (sezon@) e-s2 lost 120
// over rows 13-16.
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();

const open = (
  parcelId: string,
  row: number,
  { login = 'sahib@shoomla.az', selection = 'f1' }: { login?: string; selection?: string } = {},
) => {
  useFarmScopeStore.setState({ selection });
  signInAs(login);
  return renderApp(`${ROUTES.parcel(parcelId)}?row=${String(row)}`);
};
const card = () => screen.findByTestId('row-card');
const lossLines = (scope: HTMLElement) =>
  within(scope)
    .queryAllByTestId('row-loss')
    .map((line) => plain(line.textContent));
const materialLines = (scope: HTMLElement) =>
  within(scope)
    .queryAllByTestId('row-material')
    .map((line) => plain(line.textContent));
const REPLANT = 'Yenidən əkin';
const TRASH = t('plantings.lossVoid.trash');

describe('loss history (I-1 .. I-6, I-13, I-14)', () => {
  test('B-27 / I-1 / I-2: an open loss over a range: caption, split text, both buttons', async () => {
    open('f1k1', 61);
    const scope = await card();
    expect(await within(scope).findByText('İTKİ TARİXÇƏSİ')).toBeInTheDocument();
    // LT land LTL-16: the «— bu cərgəyə düşən qeydlər» tail is gone.
    expect(lossLines(scope)).toEqual([
      '−150 Fuji — cərgə 60–62 üzrə bölünüb · Quruma · 22 İyul 2026 Yenidən əkin',
    ]);
    const replant = within(scope).getByRole('button', { name: REPLANT });
    expect(replant).toHaveAttribute('title', t('plantings.history.replantHint'));
    expect(within(scope).getByRole('button', { name: TRASH })).toHaveAttribute('title', TRASH);
  });

  test('B-26 / I-5: a refilled loss reads «→ yeri doldurulub (date)», no buttons', async () => {
    db.losses = db.losses.map((loss) =>
      loss.id === 'ls-e2-1' ? { ...loss, filledByPlantingId: 'e2', filledOn: '2026-08-04' } : loss,
    );
    open('f1k1', 60);
    const scope = await card();
    await waitFor(() =>
      expect(lossLines(scope)).toEqual([
        '−150 Fuji — cərgə 60–62 üzrə bölünüb · Quruma · 22 İyul 2026 → yeri doldurulub (4 Avqust 2026)',
      ]),
    );
    expect(within(scope).queryByRole('button', { name: REPLANT })).not.toBeInTheDocument();
    expect(within(scope).queryByRole('button', { name: TRASH })).not.toBeInTheDocument();
  });

  test('B-26: a fill without a date reads «→ yeri doldurulub»; a one-row loss has no split text', async () => {
    db.losses = db.losses.map((loss) =>
      loss.id === 'ls-e3-1' ? { ...loss, filledByPlantingId: 'e9', filledOn: null } : loss,
    );
    open('f1k1', 10);
    const scope = await card();
    await waitFor(() =>
      expect(lossLines(scope)).toEqual([
        '−20 Rozblov · Şaxta / dolu · 2 Aprel 2026 → yeri doldurulub',
      ]),
    );
    // Only the «i» of the title (LT land LTL-5) is a button here.
    expect(
      within(scope)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual([t('common.explain')]);
  });

  test('I-2: the recorder name follows the date when the backend gives it', async () => {
    server.use(
      http.get(`${v1}/parcels/:id/rows/:n`, () =>
        HttpResponse.json({
          data: {
            row: 3,
            lengthCm: 30_000,
            trees: 100,
            approximate: false,
            planted: true,
            capacity: 100,
            sections: null,
            split: [],
            losses: [
              {
                id: 'x1',
                plantingId: 'e4',
                varietyName: 'Fuji',
                qty: 1,
                reason: 'Mexaniki zədə',
                lossDate: '2026-07-22',
                fromRow: 3,
                toRow: 3,
                filledByPlantingId: null,
                filledOn: null,
                movedToParcelId: null,
                who: 'Elçin Şəfa',
                createdAt: '2026-07-22T09:00:00.000Z',
              },
            ],
          },
        }),
      ),
    );
    open('f1k2', 3);
    const scope = await card();
    await waitFor(() =>
      expect(lossLines(scope)[0]).toBe(
        '−1 Fuji · Mexaniki zədə · 22 İyul 2026 · Elçin Şəfa Yenidən əkin',
      ),
    );
  });

  test('B-32: a row no loss covers has no caption', async () => {
    open('f1k1', 1);
    const scope = await card();
    await within(scope).findByText('MATERİALLAR');
    expect(within(scope).queryByText('İTKİ TARİXÇƏSİ')).not.toBeInTheDocument();
    expect(lossLines(scope)).toEqual([]);
  });

  test('B-31: a move with a source row is listed without buttons (Q58 a)', async () => {
    db.losses = db.losses.map((loss) =>
      loss.id === 'ls-e2-1' ? { ...loss, movedToParcelId: 'f1k2', reason: 'Köçürmə' } : loss,
    );
    open('f1k1', 62);
    const scope = await card();
    await waitFor(() =>
      expect(lossLines(scope)).toEqual([
        '−150 Fuji — cərgə 60–62 üzrə bölünüb · Köçürmə · 22 İyul 2026',
      ]),
    );
    expect(within(scope).queryByRole('button', { name: REPLANT })).not.toBeInTheDocument();
    expect(within(scope).queryByRole('button', { name: TRASH })).not.toBeInTheDocument();
  });

  test('B-28: «Yenidən əkin» on full rows opens the blocked replant dialog', async () => {
    const { user } = open('f1k1', 10);
    const scope = await card();
    await user.click(await within(scope).findByRole('button', { name: REPLANT }));
    const dialog = await screen.findByRole('dialog', { name: 'Rozblov — yenidən əkin' });
    expect(plain(within(dialog).getByText(/çıxarılan/).textContent)).toBe(
      'Alma bağı · 1-ci kvartal · cərgə 10 · çıxarılan: 20 ağac (Şaxta / dolu, 2 Aprel 2026)',
    );
    expect(
      await within(dialog).findByText(t('plantings.replantDialog.blocked')),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: t('plantings.replantDialog.fill') }),
    ).toBeInTheDocument();
  });

  test('B-29 / I-6: a replant saves, the line turns «yeri doldurulub», the buttons go', async () => {
    const { user } = open('f1k1', 61);
    const scope = await card();
    await user.click(await within(scope).findByRole('button', { name: REPLANT }));
    const dialog = await screen.findByRole('dialog', { name: 'Fuji — yenidən əkin' });
    const submit = within(dialog).getByRole('button', {
      name: t('plantings.replantDialog.submit'),
    });
    await waitFor(() => expect(submit).toBeEnabled());
    await user.click(submit);
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Fuji — yenidən əkin' })).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(lossLines(scope)[0]).toMatch(/→ yeri doldurulub/));
    expect(within(scope).queryByRole('button', { name: REPLANT })).not.toBeInTheDocument();
    expect(within(scope).queryByRole('button', { name: TRASH })).not.toBeInTheDocument();
  });

  test('B-30 / I-6: a void with a reason removes the line and the caption', async () => {
    const { user } = open('f1k1', 61);
    const scope = await card();
    await user.click(await within(scope).findByRole('button', { name: TRASH }));
    const dialog = await screen.findByRole('dialog', { name: t('plantings.lossVoid.title') });
    await user.type(within(dialog).getByRole('textbox'), 'say səhv yazılıb');
    await user.click(within(dialog).getByRole('button', { name: t('plantings.lossVoid.submit') }));
    await waitFor(() =>
      expect(within(scope).queryByText('İTKİ TARİXÇƏSİ')).not.toBeInTheDocument(),
    );
    expect(lossLines(scope)).toEqual([]);
  });

  test('I-13: a view role reads the lines, no buttons', async () => {
    open('f4k1', 14, { login: 'sezonbaxis@shoomla.az', selection: 'f4' });
    const scope = await card();
    await waitFor(() =>
      expect(lossLines(scope)).toEqual([
        '−120 Fuji — cərgə 13–16 üzrə bölünüb · Quruma · 10 İyun 2026',
      ]),
    );
    expect(within(scope).queryByRole('button', { name: REPLANT })).not.toBeInTheDocument();
    expect(within(scope).queryByRole('button', { name: TRASH })).not.toBeInTheDocument();
  });

  test('I-14: under «Bütün bağlar» the owner reads the lines without buttons', async () => {
    open('f4k1', 14, { login: 'teskilat@shoomla.az', selection: 'all' });
    const scope = await card();
    await waitFor(() => expect(lossLines(scope)).toHaveLength(1));
    expect(within(scope).queryByRole('button', { name: REPLANT })).not.toBeInTheDocument();
    expect(within(scope).queryByRole('button', { name: TRASH })).not.toBeInTheDocument();
  });

  test('I-13: the orchard owner gets both buttons on the same line', async () => {
    open('f4k1', 14, { login: 'sezon@shoomla.az', selection: 'f4' });
    const scope = await card();
    expect(await within(scope).findByRole('button', { name: REPLANT })).toBeInTheDocument();
    expect(within(scope).getByRole('button', { name: TRASH })).toBeInTheDocument();
  });
});

describe('row share of materials (I-7 .. I-12)', () => {
  test('B-33 / I-7 / I-8: a kvartal without field records: the caption and the text, no info line', async () => {
    open('f1k2', 3);
    const scope = await card();
    expect(await within(scope).findByText('MATERİALLAR')).toBeInTheDocument();
    // LT (owner 2026-12-20): the caption tail is gone, no «i» without records.
    expect(within(scope).queryByText(/cərgənin payı/)).toBeNull();
    expect(plain((await within(scope).findByTestId('row-materials-empty')).textContent)).toBe(
      'Bu kvartal üçün material qeydi yoxdur. Qeydlər Materiallar & Anbar-da yaranır — yeni kvartal yaradılanda trellis materialları avtomatik düşür, iş qeydində götürülən material da həmin kvartal üzrə yazılır.',
    );
    expect(within(scope).queryByText(/Pay təxminidir/)).not.toBeInTheDocument();
  });

  test('B-33: an orchard outside the first two (sezon@ f4k1) reads its rows and kvartal card, no error', async () => {
    open('f4k1', 14, { login: 'sezon@shoomla.az', selection: 'f4' });
    const scope = await card();
    expect(await within(scope).findByTestId('row-materials-empty')).toBeInTheDocument();
    expect(screen.queryByText(t('common.states.errorTitle'))).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: t('common.actions.retry') }),
    ).not.toBeInTheDocument();
  });

  test('I-9: whole-kvartal shares are ≈ by length, own ranges per row count', async () => {
    open('f1k1', 1);
    const scope = await card();
    await waitFor(() => expect(materialLines(scope)).toHaveLength(4));
    expect(materialLines(scope)).toEqual([
      'Məftil ≈ 100 metr kvartal üzrə 8 400 metr Anbara qaytar Yararsız',
      'Tros ≈ 14,3 metr kvartal üzrə 1 200 metr Anbara qaytar Yararsız',
      'Gripler 29 ədəd cərgə 1–85: 2 400 ədəd #metr derinliye Anbara qaytar Yararsız',
      'Anker 1 ədəd cərgə 1–90: 120 ədəd Anbara qaytar Yararsız',
    ]);
  });

  const addRange = () => {
    db.fieldMaterials = [
      ...db.fieldMaterials,
      {
        id: 'fm-r1',
        parcelId: 'f1k1',
        name: 'Məftil',
        unit: 'METRE',
        quantityMilli: 1_000_000,
        fromRow: 1,
        toRow: 4,
        note: '#metr derinliye',
      },
    ];
  };

  test('I-9 / I-10: a range record lists on its rows with its memo; the same-name kvartal record leaves them', async () => {
    addRange();
    open('f1k1', 4);
    const scope = await card();
    await waitFor(() => expect(materialLines(scope)).toHaveLength(4));
    expect(materialLines(scope)[0]).toBe(
      'Tros ≈ 14,3 metr kvartal üzrə 1 200 metr Anbara qaytar Yararsız',
    );
    expect(materialLines(scope)[3]).toBe(
      'Məftil 250 metr cərgə 1–4: 1 000 metr #metr derinliye Anbara qaytar Yararsız',
    );
  });

  test('I-9: past the range the kvartal record is split over the uncovered rows only', async () => {
    addRange();
    open('f1k1', 5);
    const next = await card();
    await waitFor(() => expect(materialLines(next)).toHaveLength(4));
    expect(materialLines(next)[0]).toBe(
      'Məftil ≈ 105 metr kvartal üzrə 8 400 metr Anbara qaytar Yararsız',
    );
  });

  test('I-12 / B-36: the info line with the «Sahə işləri» link', async () => {
    const { user, router } = open('f1k1', 1);
    const scope = await card();
    // LT (owner 2026-12-20): the info line sits in the «i» beside «MATERİALLAR».
    await waitFor(() =>
      expect(within(scope).getAllByTestId('row-material').length).toBeGreaterThan(0),
    );
    await user.click(
      within(within(scope).getByText('MATERİALLAR').parentElement!).getByRole('button', {
        name: 'İzah',
      }),
    );
    const info = await screen.findByTestId('row-materials-info');
    expect(plain(info.textContent)).toBe(
      'Pay təxminidir (≈): kvartal qeydi cərgələrə uzunluğa görə bölünür, Anker/Gripler cərgə sayına. Cərgə-cərgə ayrıca material qeydi aparılmır — gübrə/dərman sərfinin tarixi Sahə işləri jurnalındadır.',
    );
    await user.click(within(info).getByRole('link', { name: 'Sahə işləri jurnalındadır' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/field-work'));
  });

  test('B-34: «Anbara qaytar» opens the return dialog with the WHOLE record qty', async () => {
    const { user } = open('f1k1', 1);
    const scope = await card();
    await waitFor(() => expect(materialLines(scope)).toHaveLength(4));
    const tros = within(scope).getAllByTestId('row-material')[1]!;
    await user.click(within(tros).getByRole('button', { name: 'Anbara qaytar' }));
    const dialog = await screen.findByRole('dialog', {
      name: t('materials.stock.orphan.returnTitle'),
    });
    expect(within(dialog).getByRole('textbox')).toHaveValue('1200');
  });

  test('B-35: «Yararsız» opens «Yararsız — ziyan, yoxsa maya?»', async () => {
    const { user } = open('f1k1', 1);
    const scope = await card();
    await waitFor(() => expect(materialLines(scope)).toHaveLength(4));
    await user.click(within(scope).getAllByRole('button', { name: 'Yararsız' })[0]!);
    expect(
      await screen.findByRole('dialog', { name: t('materials.parcelField.lossTitle') }),
    ).toBeInTheDocument();
  });

  test('I-13: a view role reads the shares without buttons', async () => {
    open('f1k1', 1, { login: 'baxis@shoomla.az' });
    const scope = await card();
    await waitFor(() => expect(materialLines(scope)).toHaveLength(4));
    expect(materialLines(scope)[0]).toBe('Məftil ≈ 100 metr kvartal üzrə 8 400 metr');
    expect(within(scope).queryByRole('button', { name: 'Anbara qaytar' })).not.toBeInTheDocument();
  });

  test('I-14: under «Bütün bağlar» the owner reads the shares without buttons', async () => {
    open('f1k1', 1, { selection: 'all' });
    const all = await card();
    await waitFor(() => expect(materialLines(all)).toHaveLength(4));
    expect(materialLines(all)[0]).toBe('Məftil ≈ 100 metr kvartal üzrə 8 400 metr');
    expect(within(all).queryByRole('button', { name: 'Yararsız' })).not.toBeInTheDocument();
  });
});
