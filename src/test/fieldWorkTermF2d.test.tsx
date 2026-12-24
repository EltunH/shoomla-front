import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 F2d (inventory docs/inventory/fieldwork-term-complete-f2d.md, owner Q128 / Q149 a / Q152 b / Q153 a /
// Q154 a / Q159 a): the complete dialog «İşi tamamla — axşam faktı», its machine / water blocks and the entry detail's
// water line name the record orchard's own term with no case ending. Seed: Quba f1 base «Kvartal / Seksiya» (Sİ-011
// machine pruning on f1k4 with two tanks, Sİ-014 spraying, Sİ-015 piece per tree on f1k1 (84 rows), Sİ-016 irrigation
// on f1k1 served by «Göl №1», Sİ-018 irrigation done without water, Sİ-026 harvest inside the Topaz PHI, Sİ-028 work
// inside the hand re-entry time); Şamaxı f2 «Parsel / Blok» (Sİ-013 pruning on f2k1 with a tractor, no tank, inside
// the Topaz machine re-entry time of 25.10). Free text «Sahə Lotu / Zolaq» on f1 by Q132 b.
vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
type User = ReturnType<typeof renderApp>['user'];

// The mock answers a dose on a parcel with an area; `previewWith` edits the mock's own preview into what the backend
// sends for a parcel without area (I-15). The marked inner request falls through to the mock handler. PHI never
// blocks (owner Z-11 b, BW8g3 D-g6): no block-mode text.
type Preview = {
  dose: { rows: { check: string }[] } | null;
};
/** Sİ-016 as the system task «Fertiqasiya» (owner Q537 a: fertigation is its task, no tick) with one material line. */
async function fertigationLine(user: User, dialog: HTMLElement) {
  await user.click(
    await within(dialog).findByRole('button', { name: t('fieldWork.complete.addMaterial') }),
  );
  await waitFor(() =>
    expect(within(dialog).getAllByLabelText(t('fieldWork.complete.quantity'))).toHaveLength(1),
  );
  await user.type(within(dialog).getAllByLabelText(t('fieldWork.complete.quantity'))[0]!, '12');
}
const asFertigation = () => {
  db.workEntries = db.workEntries.map((entry) =>
    entry.docNo === 'Sİ-016' ? { ...entry, taskTypeId: 'tt-f1-fertigation' } : entry,
  );
};
function previewWith(edit: (preview: Preview) => void) {
  server.use(
    http.post(`${v1}/work-entries/:id/complete-preview`, async ({ request }) => {
      if (request.headers.get('x-term-test')) return undefined;
      const headers = new Headers(request.headers);
      headers.set('x-term-test', '1');
      const original = await fetch(request.url, {
        method: 'POST',
        headers,
        body: await request.text(),
      });
      const body = (await original.json()) as { data: Preview };
      edit(body.data);
      return HttpResponse.json(body, { status: original.status });
    }),
  );
}

/** Runs `body` with the free terms «Sahə Lotu / Zolaq» on Quba (Q132 b), then puts the seed back. */
async function withFreeTerms(body: () => Promise<void>) {
  const seed = { ...FARM_SETTINGS.f1! };
  FARM_SETTINGS.f1!.terminologyL2 = 'Sahə Lotu';
  FARM_SETTINGS.f1!.terminologyL3 = 'Zolaq';
  try {
    await body();
  } finally {
    Object.assign(FARM_SETTINGS.f1!, seed);
  }
}

async function openJournal(selection: string, email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await app.user.click(clear);
  return app;
}
const rowOf = async (docNo: string) => (await screen.findByText(docNo)).closest('tr')!;

async function openComplete(selection: string, docNo: string, email = 'sahib@shoomla.az') {
  const app = await openJournal(selection, email);
  await app.user.click(
    within(await rowOf(docNo)).getByRole('button', { name: t('fieldWork.journal.complete') }),
  );
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  return { ...app, dialog };
}

/** Search picker: focus opens the list, a click on the option picks. */
async function pick(user: User, combobox: HTMLElement, option: string | RegExp) {
  await user.click(combobox);
  await user.click(await within(combobox.parentElement!).findByRole('option', { name: option }));
}

const textOf = async (root: HTMLElement, shape: RegExp) =>
  plain((await within(root).findByText(shape)).textContent);

/** I-1 .. I-3 and I-5 of a measured row task: full-size button and title, the rows block, the capex text. */
async function measuredTexts(user: User, dialog: HTMLElement) {
  const full = await within(dialog).findByRole('button', { name: /^(Bütün|Whole) .+ · \d+/ });
  const actual = within(dialog).getByLabelText(t('fieldWork.complete.actual'));
  await user.type(actual, '9999');
  const rowsOver = await textOf(dialog, /cərgə var — fakt|rows — the actual/);
  await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.payable') }));
  return {
    full: plain(full.textContent),
    title: full.getAttribute('title'),
    rowsOver,
    capex: await textOf(dialog, /^(Bağ bar verənə|Set-up labour)/),
  };
}

test('Quba (base): I-1 .. I-3, I-5, I-9 read «kvartal» with no case ending', async () => {
  const { user, dialog } = await openComplete('f1', 'Sİ-011');
  expect(await measuredTexts(user, dialog)).toEqual({
    full: 'Bütün kvartal · 40 cərgə',
    title: 'Faktı tam ölçü ilə doldur: bütün kvartal və ya hədəf cərgələr',
    rowsOver: 'Bu kvartal üzrə 40 cərgə var — fakt 40-dən çox ola bilməz.',
    capex: `${t('fieldWork.complete.capexTitle')} Bağ bar verənə qədərki quruluş işçiliyi (əkin, trellis) kapitallaşdırılır — maya dəyərinə girmir. İşarəsizdirsə haqq bu kvartal üzrə «Əmək» məsrəfi kimi yazılır.`,
  });
  expect(await textOf(dialog, /^Əsas çən · qalıq/)).toBe(
    'Əsas çən · qalıq 500 L — Verilmə iş qeydinə (Sİ-011) avto-bağlanır — maya bu kvartal üzrə yazılır.',
  );
});

test('Şamaxı («Parsel»): Sİ-013 reads «parsel» in I-1 .. I-3, I-5, I-9, I-10 and no «kvartal» word', async () => {
  // f2 has no fuel tank in the seed: one tank answer for this test (I-9).
  server.use(
    http.get(`${v1}/fuel-tanks/options`, () =>
      HttpResponse.json({
        data: [{ id: 'tk-f2-test', name: 'Sınaq çəni', leftMilli: 100_000 }],
        meta: { page: 1, limit: 100, total: 1, totalCapped: false },
      }),
    ),
  );
  const { user, dialog } = await openComplete('f2', 'Sİ-013');
  expect(await textOf(dialog, /^SAHƏYƏ ÇIXIŞ XƏBƏRDARLIĞI/)).toBe(
    `SAHƏYƏ ÇIXIŞ XƏBƏRDARLIĞI: «Topaz 100 EC» 25.10.2026-də bu parsel sahəsinə vurulub, ${t('fieldWork.reEntry.mode.MACHINE')} işləri üçün çıxış müddəti 3 gündür — iş 28.10.2026-dən təhlükəsizdir. Səbəb yazın (məs. qoruyucu geyimlə) — qeydə mane olmur.`,
  );
  const texts = await measuredTexts(user, dialog);
  expect(texts).toMatchObject({
    title: 'Faktı tam ölçü ilə doldur: bütün parsel və ya hədəf cərgələr',
    capex: `${t('fieldWork.complete.capexTitle')} Bağ bar verənə qədərki quruluş işçiliyi (əkin, trellis) kapitallaşdırılır — maya dəyərinə girmir. İşarəsizdirsə haqq bu parsel üzrə «Əmək» məsrəfi kimi yazılır.`,
  });
  expect(texts.full).toMatch(/^Bütün parsel · \d+ cərgə$/);
  expect(texts.rowsOver).toMatch(/^Bu parsel üzrə \d+ cərgə var — fakt \d+-dən çox ola bilməz\.$/);
  expect(await textOf(dialog, /^Sınaq çəni · qalıq/)).toBe(
    'Sınaq çəni · qalıq 100 L — Verilmə iş qeydinə (Sİ-013) avto-bağlanır — maya bu parsel üzrə yazılır.',
  );
  const attributes = [...dialog.querySelectorAll('[placeholder], [title], [aria-label]')].map(
    (e) =>
      `${e.getAttribute('placeholder') ?? ''} ${e.getAttribute('title') ?? ''} ${e.getAttribute('aria-label') ?? ''}`,
  );
  expect(`${dialog.textContent} ${attributes.join(' ')}`).not.toMatch(/kvartal|seksiya/i);
});

test('I-6: an observation note placeholder names the level-3 term (Şamaxı «Blok»)', async () => {
  db.workEntries = db.workEntries.map((entry) =>
    entry.docNo === 'Sİ-013' ? { ...entry, taskTypeId: 'tt-f2-scout' } : entry,
  );
  const { dialog } = await openComplete('f2', 'Sİ-013');
  expect(await within(dialog).findByPlaceholderText(/^məs\. 2-ci /)).toHaveAttribute(
    'placeholder',
    'məs. 2-ci blok üzrə mildiu əlaməti, 5 sınmış parsinka',
  );
});

test('free text: a spraying names the term in I-7 materials note and I-17 dose note', async () => {
  await withFreeTerms(async () => {
    const { user, dialog } = await openComplete('f1', 'Sİ-014');
    expect(await textOf(dialog, /^Sərf seçilmiş partiyadan/)).toBe(
      'Sərf seçilmiş partiyadan (qiyməti görünür, default ən köhnə — FIFO) birbaşa anbardan çıxır və bu sahə lotu üzrə mayaya düşür.',
    );
    // LT5O-3: the dose note sits in the «i» beside the dose title.
    const doseTitle = await within(dialog).findByText(t('fieldWork.dose.title'));
    await user.click(
      within(doseTitle.parentElement!).getByRole('button', { name: t('common.explain') }),
    );
    await waitFor(() => expect(screen.getAllByRole('dialog').length).toBeGreaterThan(1));
    const tip = screen.getAllByRole('dialog').at(-1)!;
    expect(await textOf(tip, /^Norma kataloqdakı/)).toBe(
      'Norma kataloqdakı etiket dəyəridir. ml/100L · q/100L normalar işçi məhlul yazılanda yoxlanır; l/ha · kq/ha normalar sahə lotu sahəsi ilə — qeyddə cərgə intervalı varsa yalnız o cərgələrin sahəsi götürülür. Kənarlaşma qeydə mane olmur — səbəb jurnalda görünür.',
    );
  });
});

test('free text: a fertigation names the term in I-12 lake, I-14 dose note, I-16 scope (I-8 tick gone, Q537 a)', async () => {
  asFertigation();
  await withFreeTerms(async () => {
    const { user, dialog } = await openComplete('f1', 'Sİ-016');
    const lake = within(dialog).getByRole('combobox', { name: t('fieldWork.water.lake') });
    await waitFor(() => expect(lake).toHaveValue('lake-f1-1'));
    expect(
      within(lake).getByRole('option', { name: 'Göl №1 — bu sahə lotu üzrə suvarma' }),
    ).toBeInTheDocument();
    expect(within(dialog).queryByRole('checkbox', { name: /fertiqasiya/i })).toBeNull();
    await fertigationLine(user, dialog);
    expect(await textOf(dialog, /^Fertiqasiya — çən yoxdur/)).toBe(
      'Fertiqasiya — çən yoxdur, preparat suvarma suyuna qatılır. Doza hektara görə yoxlanır (sərf ÷ sahə lotu sahəsi = L/ha).',
    );
    expect(await textOf(dialog, / ha — .+ \(/)).toMatch(/ ha — bütün sahə lotu \(/);
  });
});

test('free text: I-11 the PHI warning names «bu T sahəsinə» (Q152 b)', async () => {
  await withFreeTerms(async () => {
    const { dialog } = await openComplete('f1', 'Sİ-026');
    expect(await textOf(dialog, /^PHI XƏBƏRDARLIĞI/)).toBe(
      'PHI XƏBƏRDARLIĞI: «Topaz 100 EC» 21.10.2026-də bu sahə lotu sahəsinə vurulub, gözləmə 14 gündür — təhlükəsiz yığım 04.11.2026-dən başlayır. Səbəb yazın — qeydə mane olmur; satış/ixrac üçün qalıq (MRL) riskidir.',
    );
  });
});

test('free text: I-10 the hand re-entry warning names «bu T sahəsinə» (Q152 b)', async () => {
  await withFreeTerms(async () => {
    const { dialog } = await openComplete('f1', 'Sİ-028');
    expect(await textOf(dialog, /^SAHƏYƏ ÇIXIŞ XƏBƏRDARLIĞI/)).toBe(
      `SAHƏYƏ ÇIXIŞ XƏBƏRDARLIĞI: «Topaz 100 EC» 21.10.2026-də bu sahə lotu sahəsinə vurulub, ${t('fieldWork.reEntry.mode.HAND')} işləri üçün çıxış müddəti 7 gündür — iş 28.10.2026-dən təhlükəsizdir. Səbəb yazın (məs. qoruyucu geyimlə) — qeydə mane olmur.`,
    );
  });
});

test('I-15: a per-ha norm on a parcel without area names the term', async () => {
  previewWith((preview) => {
    for (const row of preview.dose?.rows ?? []) row.check = 'NO_AREA';
  });
  asFertigation();
  await withFreeTerms(async () => {
    const { user, dialog } = await openComplete('f1', 'Sİ-016');
    await fertigationLine(user, dialog);
    expect(await textOf(dialog, /sahəsi hesablanmır/)).toMatch(
      /^.+ — sahə lotu sahəsi hesablanmır, .+ norması yoxlanmadı$/,
    );
  });
});

test('I-18: piece rows outside the parcel name the term inside «Cərgələr: …»', async () => {
  await withFreeTerms(async () => {
    const { user, dialog } = await openComplete('f1', 'Sİ-015');
    await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '30');
    await user.type(
      within(dialog).getByLabelText(t('fieldWork.piece.rows'), { exact: false }),
      '1-999',
    );
    expect(await textOf(dialog, /^Cərgələr: /)).toMatch(
      /^Cərgələr: bu sahə lotu üzrə 84 cərgə var — yazılış: /,
    );
  });
});

test('I-4: the server rule R-56 names the term under the fact', async () => {
  server.use(
    http.post(`${v1}/work-entries/:id/complete`, () =>
      HttpResponse.json(
        {
          error: {
            code: 'VALIDATION',
            message: 'Rows must be whole and within the parcel',
            rule: 'R-56',
            details: { field: 'actualMilli' },
          },
        },
        { status: 422 },
      ),
    ),
  );
  await withFreeTerms(async () => {
    const { user, dialog } = await openComplete('f1', 'Sİ-011');
    await user.type(within(dialog).getByLabelText(t('fieldWork.complete.actual')), '10');
    // Its driver is paid by the hour: the motor-hours are asked for (422 3.12.5-hours).
    await user.type(
      within(dialog).getByLabelText(t('fieldWork.machine.hours', { machine: 'Belarus MTZ-82' }), {
        exact: false,
      }),
      '2',
    );
    await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.payable') }));
    await pick(
      user,
      within(dialog).getByRole('combobox', {
        name: new RegExp(t('fieldWork.complete.assignedBy')),
      }),
      'Elşən Quliyev',
    );
    await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
    expect(await textOf(dialog, /^Cərgə faktı tam ədəd/)).toBe(
      'Cərgə faktı tam ədəd olmalı və bu sahə lotu üzrə (hədəf) cərgə sayını keçməməlidir.',
    );
  });
});

test('I-13: the entry detail of an irrigation without water names the entry orchard term', async () => {
  await withFreeTerms(async () => {
    const { user } = await openJournal('f1');
    await user.click(
      within(await rowOf('Sİ-018')).getByRole('button', {
        name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-018' }),
      }),
    );
    const detail = await screen.findByRole('dialog', { name: /Sİ-018/ });
    expect(await textOf(detail, /^Su yazılmayıb/)).toBe(
      'Su yazılmayıb — göl qalığı və bu sahə lotu üzrə su miqdarı bu işi saymır',
    );
  });
});

test('I-19 (Q407 b): «Bütün bağlar» offers no «Tamamla»; Şamaxı completes its line in its own term', async () => {
  const { user } = await openJournal(ALL_FARMS);
  expect(
    within(await rowOf('Sİ-013')).queryByRole('button', { name: t('fieldWork.journal.complete') }),
  ).not.toBeInTheDocument();
  useFarmScopeStore.setState({ selection: 'f2' });
  const complete = await waitFor(
    () =>
      within(screen.getByText('Sİ-013').closest('tr')!).getByRole('button', {
        name: t('fieldWork.journal.complete'),
      }),
    { timeout: 5000 },
  );
  await user.click(complete);
  const dialog = await screen.findByRole('dialog', { name: t('fieldWork.complete.title') });
  expect(await textOf(dialog, /^SAHƏYƏ ÇIXIŞ XƏBƏRDARLIĞI/)).toContain(
    'bu parsel sahəsinə vurulub',
  );
  expect(
    plain((await within(dialog).findByRole('button', { name: /^Bütün .+ · \d+/ })).textContent),
  ).toMatch(/^Bütün parsel · /);
});

test('I-20 en: Şamaxı reads the term as typed', async () => {
  await i18n.changeLanguage('en');
  try {
    const { user, dialog } = await openComplete('f2', 'Sİ-013');
    expect(await textOf(dialog, /^RE-ENTRY WARNING/)).toMatch(
      /^RE-ENTRY WARNING: «Topaz 100 EC» was sprayed on this Parsel on 25\.10\.2026, /,
    );
    const texts = await measuredTexts(user, dialog);
    expect(texts.full).toMatch(/^Whole Parsel · /);
    expect(texts.title).toBe(
      'Fill the actual with the full size: the whole Parsel or the target rows',
    );
    expect(texts.rowsOver).toMatch(
      /^The Parsel has \d+ rows — the actual cannot be more than \d+\.$/,
    );
    expect(texts.capex).toMatch(
      /Unticked, the wage is booked to this Parsel as a «Labour» expense\.$/,
    );
  } finally {
    await i18n.changeLanguage('az');
  }
});

test('gate G-4: the full-size button wraps a long free-text term instead of running past the dialog', async () => {
  const { dialog } = await openComplete('f1', 'Sİ-011');
  const full = await within(dialog).findByRole('button', { name: /^Bütün kvartal · 40 cərgə$/ });
  expect(full).not.toHaveClass('whitespace-nowrap');
  expect(full).toHaveClass('min-w-0');
  // Gate G-12: the icon keeps its 14 px when the text wraps.
  expect(full.querySelector('svg')).toHaveClass('shrink-0');
});
