import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 F2e (inventory docs/inventory/materials-term-writeoff-f2e.md, owner Q128 / Q138 a / Q147 b / Q155 b /
// Q156 a / Q159 a): the materials stock, the kvartal detail field materials, the row card share, the Ziyan record form
// and detail and the Kassa «Məxaric (digər)» description name the orchard's own term with no case ending. Seed: Quba
// f1 base «Kvartal»; Şamaxı f2 «Parsel» (f2k4 «Alma · 2-ci parsel», 20 rows: fm-5 Məftil 2 000 metr over the whole
// parcel, fm-6 500 metr rows 8-12; f2k1 has no field record).
vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
type User = ReturnType<typeof renderApp>['user'];

const FOOT = (term: string) =>
  `Yararsız kimi işarələnməyən material sistemdə mövcud görünür — anbar yoxlamasında uyğunsuzluq yaranar. Anbara baxılarkən ${term} səviyyəsi yetərlidir; konkret cərgədə onun tam material siyahısı görünür.`;

function openStock(selection: string) {
  useFarmScopeStore.setState({ selection });
  signInAs('sahib@shoomla.az');
  return renderApp(MODULE_PATHS.materials);
}

/** An orphan field record on Şamaxı f2k4 (20 rows): its own rows run past the parcel (P:7972). */
const addShamakhiOrphan = () => {
  db.fieldMaterials = [
    ...db.fieldMaterials,
    {
      id: 'fm-f2e',
      parcelId: 'f2k4',
      name: 'Anker',
      unit: 'PIECE',
      quantityMilli: 10_000,
      fromRow: 1,
      toRow: 25,
      note: null,
      rowsExplicit: true,
    },
  ];
};

describe('Materiallar › Anbar (I-1 .. I-3, I-22)', () => {
  test('Quba (base): the foot note reads «kvartal səviyyəsi»', async () => {
    openStock('f1');
    expect(await screen.findByText(FOOT('kvartal'))).toBeVisible();
  });

  test('Şamaxı: foot note, orphan place tip and the return text name «parsel»', async () => {
    addShamakhiOrphan();
    const { user } = openStock('f2');
    expect(await screen.findByText(FOOT('parsel'))).toBeVisible();
    const group = within(
      screen
        .getByRole('heading', { name: t('materials.stock.states.IN_FIELD.label') })
        .closest('section')!,
    );
    await user.click(await group.findByRole('button', { name: /^Anker/ }));
    expect(group.getByText(t('materials.stock.orphan.placeChip'))).toHaveAttribute(
      'title',
      'Parsel redaktəsində cərgə sayı azaldılıb — bu qeyd artıq mövcud olmayan cərgəyə istinad edir. Material salamatdırsa «anbara qaytar» (yenidən istifadə); həqiqətən itibsə/yararsızdırsa «ziyan yaz».',
    );
    await user.click(group.getByRole('button', { name: t('materials.stock.orphan.returnPill') }));
    const dialog = await screen.findByRole('dialog', {
      name: t('materials.stock.orphan.returnTitle'),
    });
    expect(plain(dialog.textContent)).toContain(
      'Material yenidən istifadəyə açılır (götürmə/sərf/transfer); parsel-cərgə istinadı təmizlənir, əməliyyat auditə yazılır.',
    );
  });

  test('«Bütün bağlar» (sahib@ over Quba + Şamaxı): base foot note (Q137 a), each orphan tip in its row orchard term (gate G-7, Q147 b)', async () => {
    addShamakhiOrphan();
    const { user } = openStock(ALL_FARMS);
    expect(await screen.findByText(FOOT('kvartal'))).toBeVisible();
    // The orphans of Quba f1k1 and Şamaxı f2k4 (one «Anker» row each): each tip names its own orchard's term.
    const group = within(
      screen
        .getByRole('heading', { name: t('materials.stock.states.IN_FIELD.label') })
        .closest('section')!,
    );
    for (const row of await group.findAllByRole('button', { name: /^Anker/ }))
      await user.click(row);
    const tips = group
      .getAllByText(t('materials.stock.orphan.placeChip'))
      .map((chip) => chip.getAttribute('title')?.split(' ')[0])
      .sort();
    expect(tips).toEqual(['Kvartal', 'Parsel']);
  });
});

describe('kvartal detail and row card (I-4 .. I-9)', () => {
  const openParcel = (path: string) => {
    useFarmScopeStore.setState({ selection: 'f2' });
    signInAs('sahib@shoomla.az');
    return renderApp(path);
  };

  test('Şamaxı f2k4: the whole-parcel record «bütün parsel», the loss «Maya» hint «parsel mayası»', async () => {
    const { user } = openParcel(ROUTES.parcel('f2k4'));
    await user.click(
      await screen.findByRole('button', { name: /^Sahədəki materiallar · 2 qeyd$/ }),
    );
    const rows = screen.getAllByTestId('field-record');
    expect(plain(rows[0]!.textContent)).toBe(
      'Məftil2 000 metr · bütün parselAnbara qaytarYararsız',
    );
    await user.click(within(rows[0]!).getByRole('button', { name: 'Yararsız' }));
    const dialog = within(
      await screen.findByRole('dialog', { name: t('materials.parcelField.lossTitle') }),
    );
    expect(dialog.getByRole('button', { name: /^Maya/ })).toHaveTextContent(
      'Mayanormal köhnəlmə — parsel mayası',
    );
  });

  test('Şamaxı f2k4 row 13: caption tail, «parsel üzrə 2 000 metr» and the info line', async () => {
    openParcel(`${ROUTES.parcel('f2k4')}?row=13`);
    const scope = await screen.findByTestId('row-card');
    // LT (owner 2026-12-20): no caption tail; the info line sits in the «i» beside «MATERİALLAR».
    await waitFor(() => expect(within(scope).getAllByTestId('row-material')).toHaveLength(1));
    expect(within(scope).queryByText(/cərgənin payı/)).toBeNull();
    expect(plain(within(scope).getByTestId('row-material').textContent)).toBe(
      'Məftil ≈ 102 metr parsel üzrə 2 000 metr Anbara qaytar Yararsız',
    );
    fireEvent.click(
      within(within(scope).getByText('MATERİALLAR').parentElement!).getByRole('button', {
        name: 'İzah',
      }),
    );
    expect(plain((await screen.findByTestId('row-materials-info')).textContent)).toMatch(
      /^Pay təxminidir \(≈\): parsel qeydi cərgələrə uzunluğa görə bölünür, /,
    );
  });

  test('Şamaxı f2k1 row 1 (no field record): the «none» text with «parsel»', async () => {
    openParcel(`${ROUTES.parcel('f2k1')}?row=1`);
    const scope = await screen.findByTestId('row-card');
    expect(plain((await within(scope).findByTestId('row-materials-empty')).textContent)).toBe(
      'Bu parsel üçün material qeydi yoxdur. Qeydlər Materiallar & Anbar-da yaranır — yeni parsel yaradılanda trellis materialları avtomatik düşür, iş qeydində götürülən material da həmin parsel üzrə yazılır.',
    );
  });
});

describe('Ziyan record form (I-11 .. I-18, I-20)', () => {
  async function openRecord(selection = 'f1') {
    useFarmScopeStore.setState({ selection });
    signInAs('sahib@shoomla.az');
    const view = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
    await screen.findByText(t('finance.writeOffs.note'));
    await view.user.click(
      screen.getByRole('button', { name: t('finance.tabs.write-offs.action') }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.writeOffForm.title') }),
    );
    return { ...view, dialog };
  }
  const setSelect = (combobox: HTMLElement, value: string) =>
    fireEvent.change(combobox, { target: { value } });
  async function options(user: User, combobox: HTMLElement) {
    await user.click(combobox);
    const list = await within(combobox.parentElement!).findAllByRole('option');
    const names = list.map((item) => plain(item.textContent));
    await user.keyboard('{Escape}');
    return names;
  }

  test('«Bağ» = Şamaxı under Quba: label, placeholder, options «… parsel», recent, field notes, infra hint', async () => {
    const { user, dialog } = await openRecord('f1');
    setSelect(dialog.getByRole('combobox', { name: /^Bağ/ }), 'f2');
    setSelect(
      dialog.getByRole('combobox', { name: t('finance.writeOffForm.category') }),
      'MATERIAL',
    );
    const picker = await waitFor(() => dialog.getByRole('combobox', { name: /^Parsel/ }));
    expect(picker).toHaveAttribute('placeholder', 'parsel axtar… (boş = bütün bağ)');
    // I-20: the options carry the form orchard's term, not the screen's.
    await waitFor(async () =>
      expect(await options(user, picker)).toEqual([
        'Üzüm bağı · 1-ci parsel',
        'Üzüm bağı · 2-ci parsel',
        'Alma bağı · 1-ci parsel',
        'Alma bağı · 2-ci parsel',
      ]),
    );
    await user.click(picker);
    await user.click(
      await within(picker.parentElement!).findByRole('option', { name: 'Alma bağı · 2-ci parsel' }),
    );
    expect(
      await dialog.findByText(
        'Yadda saxlayanda yazdığınız miqdar SEÇİLƏN PARSEL ÜZRƏ sahə materialından çıxır və «Yararsız» sətrinə köçür — sahə qalığı real azalır. Pul hərəkəti yaranmır: alış xərci onsuz da yazılıb.',
      ),
    ).toBeVisible();
    expect(
      await dialog.findByText(
        /^Bu parsel üzrə son 14 gündə iş qeydi yoxdur\.$|^Bu parsel üzrə son 14 günün işləri$/,
      ),
    ).toBeInTheDocument();
    // f2k3 «Alma bağı · 1-ci parsel» has no field material.
    await user.click(picker);
    await user.click(
      await within(picker.parentElement!).findByRole('option', { name: 'Alma bağı · 1-ci parsel' }),
    );
    expect(
      await dialog.findByText(
        'Bu parsel üzrə qeydli sahə materialı yoxdur. Anbar materialı üçün Parsel xanasını «— bütün bağ» edin; sahə materialı parsel üzrə iş qeydi sərfi və ya parsel quruluşu ilə düşür.',
      ),
    ).toBeVisible();
    setSelect(
      dialog.getByRole('combobox', { name: t('finance.writeOffForm.category') }),
      'INFRASTRUCTURE',
    );
    expect(
      dialog.getByText(
        'İnfrastruktur — reyestrsiz obyektlərdir (hasar, su xətti, anbar damı, yol…): sərbəst təsvir yazın. QEYD: parsel quruluş materialları (şpaler, tros, boru, parsinka) üçün «Material» kateqoriyası + parsel seçimi daha düzgündür — stok real azalsın.',
      ),
    ).toBeVisible();
  });

  test('Quba (base) form: «Kvartal», the recent works title «Bu kvartal üzrə son 14 günün işləri»', async () => {
    // Sİ-011 of 26.10 on f1k4 is inside the last 14 days of 30.10 (as finance.test.tsx).
    vi.useFakeTimers({ now: new Date('2026-10-30T09:00:00Z'), toFake: ['Date'] });
    onTestFinished(() => void vi.useRealTimers());
    const { user, dialog } = await openRecord('f1');
    const picker = dialog.getByRole('combobox', { name: /^Kvartal/ });
    expect(picker).toHaveAttribute('placeholder', 'kvartal axtar… (boş = bütün bağ)');
    await user.click(picker);
    await user.click(
      await within(picker.parentElement!).findByRole('option', { name: /^Şaftalı bağı · 1-ci/ }),
    );
    expect(await dialog.findByText('Bu kvartal üzrə son 14 günün işləri')).toBeInTheDocument();
  });

  test('a 409 STOCK_INSUFFICIENT on a Şamaxı parcel names «parsel» in the toast', async () => {
    const { user, dialog } = await openRecord('f2');
    setSelect(
      dialog.getByRole('combobox', { name: t('finance.writeOffForm.category') }),
      'MATERIAL',
    );
    const picker = dialog.getByRole('combobox', { name: /^Parsel/ });
    await user.click(picker);
    await user.click(
      await within(picker.parentElement!).findByRole('option', { name: 'Alma bağı · 2-ci parsel' }),
    );
    const material = dialog.getByRole('combobox', { name: /^Material/ });
    await user.click(material);
    await user.click(
      await within(material.parentElement!).findByRole('option', { name: /^Məftil/ }),
    );
    await user.type(dialog.getByRole('textbox', { name: /^Miqdar/ }), '5');
    // A loss always names its reason (owner 2026-11-30, BW8j8).
    await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), 'qırıldı');
    const save = dialog.getByRole('button', { name: t('finance.writeOffForm.save') });
    await waitFor(() => expect(save).toBeEnabled());
    server.use(
      http.post('*/v1/finance/write-offs', () =>
        HttpResponse.json(
          { error: { code: 'STOCK_INSUFFICIENT', message: 'x', details: { availableMilli: 1 } } },
          { status: 409 },
        ),
      ),
    );
    await user.click(save);
    expect(
      await screen.findByText(
        'Bu parsel üzrə sahə materialı bu qədər deyil — siyahı yeniləndi, miqdarı yoxlayın.',
      ),
    ).toBeVisible();
  });

  test('free text («Sahə Lotu») on Quba: the typed words, lower case inside a sentence', async () => {
    const before = FARM_SETTINGS.f1!.terminologyL2;
    FARM_SETTINGS.f1!.terminologyL2 = 'Sahə Lotu';
    try {
      const { dialog } = await openRecord('f1');
      const picker = await waitFor(() => dialog.getByRole('combobox', { name: /^Sahə Lotu/ }));
      expect(picker).toHaveAttribute('placeholder', 'sahə lotu axtar… (boş = bütün bağ)');
    } finally {
      FARM_SETTINGS.f1!.terminologyL2 = before;
    }
  });
});

describe("Ziyan detail (I-10, owner Q147 b: the row's own orchard)", () => {
  const addShamakhiRecord = () => {
    db.writeOffs = [
      ...db.writeOffs,
      {
        id: 'wo-f2e',
        farmId: 'f2',
        businessDate: '2026-11-01',
        category: 'PRODUCT',
        parcelId: 'f2k4',
        description: 'Şamaxı itki',
        quantityMilli: null,
        unit: null,
        value: null,
        reason: 'dolu',
        materialId: null,
        machineId: null,
        createdByName: null,
        createdAt: '2026-11-01T08:00:00.000Z',
      },
    ];
  };
  async function openDetail(selection: string) {
    addShamakhiRecord();
    useFarmScopeStore.setState({ selection });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
    await user.click(await screen.findByRole('button', { name: /^Şamaxı itki.* — ətraflı$/ }));
    return within(await screen.findByRole('dialog', { name: t('finance.writeOffs.detail.title') }));
  }

  test('Şamaxı row under «Bütün bağlar»: «Parsel/cərgə detalına keç»', async () => {
    const detail = await openDetail(ALL_FARMS);
    expect(detail.getByRole('button', { name: 'Parsel/cərgə detalına keç' })).toBeVisible();
  });

  test('Şamaxı row with Şamaxı selected: «Parsel/cərgə detalına keç»', async () => {
    const detail = await openDetail('f2');
    expect(detail.getByRole('button', { name: 'Parsel/cərgə detalına keç' })).toBeVisible();
  });
});

test('Kassa «Məxaric (digər)» with the Şamaxı kassa names the «parsel bölgüsü» (I-19)', async () => {
  useFarmScopeStore.setState({ selection: 'f2' });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await screen.findByText(t('finance.cash.balanceOf', { farm: 'Şamaxı Bağı' }));
  await user.click(screen.getByRole('button', { name: t('finance.tabs.cash.action') }));
  const drawer = within(await screen.findByRole('dialog', { name: t('finance.cashOp.title') }));
  await user.selectOptions(drawer.getByLabelText(t('finance.cashOp.kind')), 'CASH_OUT');
  expect(
    drawer.getByText(
      'Kənara pul çıxışı: kredit qaytarılması, səhv düzəlişi kimi dar hallar. Təsərrüfat xərcidirsə, Məsrəf modulunda yazın (kateqoriya + parsel bölgüsü ora bağlıdır). Səbəb qeydi məcburidir.',
    ),
  ).toBeVisible();
});

test('en locale: the Şamaxı Ziyan form and the row card take the term as typed', async () => {
  await i18n.changeLanguage('en');
  try {
    useFarmScopeStore.setState({ selection: 'f2' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
    await user.click(
      await screen.findByRole('button', { name: t('finance.tabs.write-offs.action') }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.writeOffForm.title') }),
    );
    fireEvent.change(dialog.getByRole('combobox', { name: t('finance.writeOffForm.category') }), {
      target: { value: 'MATERIAL' },
    });
    const picker = await waitFor(() => dialog.getByRole('combobox', { name: /^Parsel/ }));
    expect(picker).toHaveAttribute('placeholder', 'search Parsel… (empty = whole orchard)');
    await user.click(picker);
    // The last option: f2k4 «Alma … 2 … parsel» with field material.
    const all = await within(picker.parentElement!).findAllByRole('option');
    await user.click(all.at(-1)!);
    expect(
      await dialog.findByText(
        /^On save the quantity you enter leaves the field material of the CHOSEN PARSEL and moves/,
      ),
    ).toBeVisible();
  } finally {
    await i18n.changeLanguage('az');
  }
});
