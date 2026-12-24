import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { getResponse, http, HttpResponse } from 'msw';
import { createSessionBridge } from '@/features/auth';
import { fieldWorkApi } from '@/features/field-work/api/fieldWorkApi';
import { workEntrySchema } from '@/features/field-work/schemas';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { fieldWorkHandlers } from '@/mocks/handlers/fieldWork';
import { issueSession } from '@/mocks/session';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 B19b (audit FW-06, AN-163; draft docs/inventory/drafts/fieldwork-norm-dose-b19b.md, map
// wiki/prototype/Field Work Detail Logic.md §3.9, §3.10, Field Work Journal Logic.md §6, P:15332-15359, P:11045-11048):
// the below-norm figures and the dose line of the entry detail and the journal chips' tooltips. Every figure is the
// backend's; the app only formats it (0.1 in the norm rows, P:15341).
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const NB = ' ';
const byDoc = (docNo: string) => db.workEntries.find((entry) => entry.docNo === docNo)!;
const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;

/**
 * The figures asked of the backend (BR-29, b3.md R-11) and not served yet, by it or by the mock: a test that reads them
 * adds them to the mock's answers from the stored flag.
 */
type Served = { id: string; belowNorm: object | null };
function serveNormTotals() {
  const withTotals = (row: Served): Served => {
    const flag = db.workEntries.find((entry) => entry.id === row.id)?.belowNorm;
    if (!flag || !('heads' in flag)) return row;
    const { heads, unit, isHarvest, normTotalMilli, actualTotalMilli } = flag;
    const { shortfallMilli, shortfallPct } = flag;
    const totals = { normTotalMilli, actualTotalMilli, shortfallMilli, shortfallPct };
    return { ...row, belowNorm: { ...row.belowNorm, heads, unit, isHarvest, ...totals } };
  };
  const answer = async ({ request }: { request: Request }) => {
    const live = (await getResponse(fieldWorkHandlers, request))!;
    if (!live.ok) return live;
    const body = (await live.json()) as { data: Served | Served[] };
    const data = Array.isArray(body.data) ? body.data.map(withTotals) : withTotals(body.data);
    return HttpResponse.json({ ...body, data }, { status: live.status });
  };
  server.use(
    http.get(`${v1}/work-entries`, answer),
    http.get(`${v1}/work-entries/:id`, answer),
    http.post(`${v1}/work-entries/:id/complete`, answer),
  );
}

async function read<T>(path: string): Promise<T> {
  const owner = USERS.find((user) => user.email === 'sahib@shoomla.az')!;
  const response = await fetch(`${v1}${path}`, {
    headers: { Authorization: `Bearer ${issueSession(owner.id).accessToken}` },
  });
  expect(response.status).toBe(200);
  return ((await response.json()) as { data: T }).data;
}

async function openJournal(email: string) {
  signInAs(email);
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await user.click(clear);
  return user;
}

async function openEntry(email: string, docNo: string) {
  const user = await openJournal(email);
  await screen.findByText(docNo);
  await user.click(
    within(rowOf(docNo)).getByRole('button', { name: t('fieldWork.journal.viewEntry', { docNo }) }),
  );
  return screen.findByRole('dialog', { name: new RegExp(docNo) });
}

/** The «NƏTİCƏ NORMADAN AŞAĞIDIR» block: its rows «label | value» and its footer (P:4617-4629). */
function normBlock(dialog: HTMLElement) {
  const box = within(dialog).getByText(t('fieldWork.detail.belowNorm')).parentElement!;
  return {
    rows: [...box.querySelectorAll('dl > div')].map((row) =>
      [...row.children].map((part) => part.textContent).join(' | '),
    ),
    footer: box.lastElementChild!.textContent,
  };
}
const doseLine = (dialog: HTMLElement) => within(dialog).getByText(/^Doza kənarı \(±/).textContent;
const chipTitle = (docNo: string, label: string) =>
  within(rowOf(docNo)).getByText(label).closest('[title]')!.getAttribute('title');

const SI007 = [
  'İşləyən işçi sayı: | 8 nəfər',
  `Yığmalı idilər — norma ilə (8 nəfər × 600 kq): | 4${NB}800 kq`,
  `Faktiki yığıblar: | 4${NB}000 kq`,
  'Normadan az: | 800 kq — yəni 17% az',
  'Norma haradan: | reyestrdə əl ilə təyin edilib',
];
const SI009 = [
  'İşləyən işçi sayı: | 5 nəfər',
  'Görməli idilər — norma ilə (5 nəfər × 5 cərgə): | 25 cərgə',
  'Faktiki görüblər: | 5 cərgə',
  'Normadan az: | 20 cərgə — yəni 80% az',
  'Norma haradan: | son qeydlərin medianı (5 qeyd)',
];
const SI019 =
  'Doza kənarı (±20% hədd): Topaz 100 EC — fakt 400 vs norma 40 ml/100L (+900%) · səbəb: Zərərverici sıxlığına ' +
  'görə güclü doza · işçi məhlul 250 L · 3 çən';

test('AN-163: the entry read keeps the below-norm and dose figures', async () => {
  serveNormTotals();
  const entry = workEntrySchema.parse(
    await read<unknown>(`/work-entries/${byDoc('Sİ-007').id}?farmId=f1`),
  );
  // openapi `BelowNormResponseDTO` with the BR-29 extras (BW8g1).
  expect(entry.belowNorm).toEqual({
    reason: 'Son toplama, az məhsul',
    perHeadMilli: 500_000,
    medianPerHeadMilli: 600_000,
    sampleSize: 0,
    thresholdPct: 20,
    heads: 8,
    unit: 'kq',
    isHarvest: true,
    normTotalMilli: 4_800_000,
    actualTotalMilli: 4_000_000,
    shortfallMilli: 800_000,
    shortfallPct: 17,
    source: 'MANUAL',
  });
  const spray = workEntrySchema.parse(
    await read<unknown>(`/work-entries/${byDoc('Sİ-019').id}?farmId=f1`),
  );
  // openapi `DoseDeviationResponseDTO` (the name from the catalogue), the tanks on the row (BW8g1).
  expect(spray.doseDeviation).toEqual({
    reason: 'Zərərverici sıxlığına görə güclü doza',
    thresholdPct: 20,
    items: [
      {
        materialId: 'mat-f1-topaz',
        doseUnit: 'ML_PER_100L',
        actualMilli: 400_000,
        normMilli: 40_000,
        pct: 900,
      },
    ],
  });
  expect(spray.tankCount).toBe(3);
  // A legacy flag without figures (prototype Sİ-992) has no backend shape (every flag carries the check's figures):
  // the mock answers the check's figures now, here none (BW8g1 G1-14).
  const legacy = workEntrySchema.parse(
    await read<unknown>(`/work-entries/${byDoc('Sİ-018').id}?farmId=f1`),
  );
  expect(legacy.belowNorm).toEqual({
    reason: '',
    perHeadMilli: 0,
    medianPerHeadMilli: 0,
    sampleSize: 0,
    thresholdPct: 20,
  });
});

test('B-1, B-9: a harvest below a manual norm, heads > 0 (Sİ-007)', async () => {
  serveNormTotals();
  const dialog = await openEntry('sahib@shoomla.az', 'Sİ-007');
  expect(normBlock(dialog)).toEqual({
    rows: SI007,
    footer: 'Səbəb (tamamlayanda yazılıb): Son toplama, az məhsul',
  });
});

test('B-2, B-9: a non-harvest task below the median of n lines (Sİ-009)', async () => {
  serveNormTotals();
  const dialog = await openEntry('sahib@shoomla.az', 'Sİ-009');
  expect(normBlock(dialog).rows).toEqual(SI009);
});

// What the backend sends today (work-entry-response.dto.ts:41-64): per head, the sample, the limit and the source.
test('the served flag alone: a hand norm is named as such, never as «0 qeydin medianı» (Sİ-007)', async () => {
  const entry = await read<{ belowNorm: object }>(`/work-entries/${byDoc('Sİ-007').id}?farmId=f1`);
  expect(entry.belowNorm).toEqual({
    reason: 'Son toplama, az məhsul',
    perHeadMilli: 500_000,
    medianPerHeadMilli: 600_000,
    sampleSize: 0,
    thresholdPct: 20,
    source: 'MANUAL',
  });
  const dialog = await openEntry('sahib@shoomla.az', 'Sİ-007');
  expect(normBlock(dialog)).toEqual({
    rows: [
      'Norma — adambaşı: | 600 kq',
      'Faktiki yığılıb — adambaşı: | 500 kq',
      'Normadan az: | —',
      'Norma haradan: | reyestrdə əl ilə təyin edilib',
      'Kənarlaşma həddi: | 20%',
    ],
    footer: 'Səbəb (tamamlayanda yazılıb): Son toplama, az məhsul',
  });
  expect(chipTitle('Sİ-007', t('fieldWork.flags.belowNorm'))).toBe(
    'Norma (adambaşı, reyestrdə əl ilə təyin edilib): 600 kq · fakt: 500 · hədd 20%. Səbəb: Son toplama, az məhsul',
  );
  expect(chipTitle('Sİ-009', t('fieldWork.flags.belowNorm'))).toBe(
    'Norma (adambaşı, 5 qeydin medianı): 5 cərgə · fakt: 1 · hədd 20%. Səbəb: Yeni işçilər, təlim günü',
  );
});

test('B-8: a flag without a reason: «— səbəb yazılmayıb», the backend figures, never the reason alone (Sİ-018, BW8g1 G1-14)', async () => {
  const dialog = await openEntry('sahib@shoomla.az', 'Sİ-018');
  expect(normBlock(dialog)).toEqual({
    rows: [
      'Norma — adambaşı (son işlərin ortalaması): | 0 cərgə',
      'Faktiki — adambaşı: | 0 cərgə',
      'Normadan az: | —',
      'Norma haradan: | son qeydlərin medianı (0 qeyd)',
      'Kənarlaşma həddi: | 20%',
    ],
    footer: 'Səbəb (tamamlayanda yazılıb): — səbəb yazılmayıb',
  });
});

test('B-3, B-4, B-5, B-6, B-7, B-9: rounding to 0.1, per-head rows, fact 0, 0 %, median without a count', async () => {
  serveNormTotals();
  const patch = (docNo: string, belowNorm: object) => {
    const entry = byDoc(docNo);
    entry.belowNorm = { ...entry.belowNorm!, ...belowNorm };
  };
  // B-7: no head count (Sİ-991 shape): per-head rows, 3,25 -> «3,3», 1,75 -> «1,8».
  patch('Sİ-007', {
    heads: 0,
    normPerHeadMilli: 5_000,
    actualPerHeadMilli: 3_250,
    normTotalMilli: 0,
    actualTotalMilli: 0,
    shortfallMilli: 1_750,
    shortfallPct: 35,
    source: 'MEDIAN',
    sampleCount: 7,
  });
  // B-3: 1,33 × 3 (Sİ-086 shape): 3,99 -> «4», 71,01 -> «71».
  patch('Sİ-009', {
    heads: 3,
    normPerHeadMilli: 25_000,
    actualPerHeadMilli: 1_330,
    normTotalMilli: 75_000,
    actualTotalMilli: 3_990,
    shortfallMilli: 71_010,
    shortfallPct: 95,
  });
  // B-4 / B-5 / B-6: fact 0 against a 0 norm: no « — yəni …»; median without a count.
  const other = byDoc('Sİ-010');
  other.belowNorm = {
    reason: 'test',
    heads: 2,
    unit: 'cərgə',
    isHarvest: false,
    normPerHeadMilli: 0,
    actualPerHeadMilli: 0,
    normTotalMilli: 0,
    actualTotalMilli: 0,
    shortfallMilli: 0,
    shortfallPct: 0,
    source: 'MEDIAN',
    sampleCount: 0,
  };
  const user = await openJournal('sahib@shoomla.az');
  await screen.findByText('Sİ-007');
  expect(chipTitle('Sİ-007', t('fieldWork.flags.belowNorm'))).toBe(
    'Norma (adambaşı): 5 kq · fakt: 3,25 — 1,8 az. Səbəb: Son toplama, az məhsul',
  );
  const open = async (docNo: string) => {
    await user.click(
      within(rowOf(docNo)).getByRole('button', {
        name: t('fieldWork.journal.viewEntry', { docNo }),
      }),
    );
    const dialog = await screen.findByRole('dialog', { name: new RegExp(docNo) });
    const { rows } = normBlock(dialog);
    await user.click(within(dialog).getByRole('button', { name: t('common.actions.close') }));
    return rows;
  };
  expect(await open('Sİ-007')).toEqual([
    'Norma — adambaşı (son işlərin ortalaması): | 5 kq',
    'Faktiki yığılıb — adambaşı: | 3,3 kq',
    'Normadan az: | 1,8 kq — yəni 35% az',
    'Norma haradan: | son qeydlərin medianı (7 qeyd)',
  ]);
  expect(await open('Sİ-009')).toEqual([
    'İşləyən işçi sayı: | 3 nəfər',
    'Görməli idilər — norma ilə (3 nəfər × 25 cərgə): | 75 cərgə',
    'Faktiki görüblər: | 4 cərgə',
    'Normadan az: | 71 cərgə — yəni 95% az',
    'Norma haradan: | son qeydlərin medianı (5 qeyd)',
  ]);
  expect(await open('Sİ-010')).toEqual([
    'İşləyən işçi sayı: | 2 nəfər',
    'Görməli idilər — norma ilə (2 nəfər × 0 cərgə): | 0 cərgə',
    'Faktiki görüblər: | 0 cərgə',
    'Normadan az: | 0 cərgə',
    'Norma haradan: | son qeydlərin medianı',
  ]);
});

test('B-7: a non-harvest line without a head count reads «Faktiki — adambaşı:»', async () => {
  serveNormTotals();
  const entry = byDoc('Sİ-009');
  entry.belowNorm = { ...entry.belowNorm!, heads: 0 };
  const dialog = await openEntry('sahib@shoomla.az', 'Sİ-009');
  expect(normBlock(dialog).rows[1]).toBe('Faktiki — adambaşı: | 1 cərgə');
});

test('B-11: the dose line with the solution and the tank count (Sİ-019)', async () => {
  const dialog = await openEntry('sahib@shoomla.az', 'Sİ-019');
  expect(doseLine(dialog)).toBe(SI019);
});

test('B-12: two items, no reason, the solution and the tanks', async () => {
  const entry = byDoc('Sİ-019');
  entry.solutionMilli = 250_000;
  entry.doseDeviation = {
    reason: '',
    limitPct: 20,
    tankCount: 3,
    items: [
      {
        materialName: 'Topaz 100 EC',
        doseUnit: 'L_PER_HA',
        actualMilli: 1_500,
        normMilli: 1_200,
        deviationPct: 25,
      },
      {
        materialName: 'Mis kuporosu',
        doseUnit: 'KG_PER_HA',
        actualMilli: 500,
        normMilli: 1_000,
        deviationPct: -50,
      },
    ],
  };
  const user = await openJournal('sahib@shoomla.az');
  await screen.findByText('Sİ-019');
  expect(chipTitle('Sİ-019', t('fieldWork.flags.dose'))).toBe(
    'Doza kənarı (±20%): Topaz 100 EC +25%, Mis kuporosu -50% · səbəb: —',
  );
  await user.click(
    within(rowOf('Sİ-019')).getByRole('button', {
      name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-019' }),
    }),
  );
  const dialog = await screen.findByRole('dialog', { name: /Sİ-019/ });
  expect(doseLine(dialog)).toBe(
    'Doza kənarı (±20% hədd): Topaz 100 EC — fakt 1,5 vs norma 1,2 l/ha (+25%); Mis kuporosu — fakt 0,5 vs norma 1 kq/ha ' +
      '(-50%) · səbəb: — · işçi məhlul 250 L · 3 çən',
  );
});

test('B-13, B-14: tanks without a solution have no tank text; a 0 % item has no sign', async () => {
  const entry = byDoc('Sİ-019');
  entry.solutionMilli = null;
  entry.doseDeviation = {
    reason: '',
    limitPct: 25,
    tankCount: 3,
    items: [
      {
        materialName: 'Topaz 100 EC',
        doseUnit: 'L_PER_HA',
        actualMilli: 1_200,
        normMilli: 1_200,
        deviationPct: 0,
      },
    ],
  };
  const dialog = await openEntry('sahib@shoomla.az', 'Sİ-019');
  expect(doseLine(dialog)).toBe(
    'Doza kənarı (±25% hədd): Topaz 100 EC — fakt 1,2 vs norma 1,2 l/ha (0%) · səbəb: —',
  );
});

test('B-10, B-15: the chips carry the figures in their title', async () => {
  serveNormTotals();
  await openJournal('sahib@shoomla.az');
  await screen.findByText('Sİ-007');
  const below = t('fieldWork.flags.belowNorm');
  expect(chipTitle('Sİ-007', below)).toBe(
    `8 nəfər norma ilə 4${NB}800 kq etməli idi, edib 4${NB}000 — 800 az. Səbəb: Son toplama, az məhsul`,
  );
  expect(chipTitle('Sİ-009', below)).toBe(
    '5 nəfər norma ilə 25 cərgə etməli idi, edib 5 — 20 az. Səbəb: Yeni işçilər, təlim günü',
  );
  expect(chipTitle('Sİ-018', below)).toBe(
    'Norma (adambaşı, 0 qeydin medianı): 0 cərgə · fakt: 0 · hədd 20%. Səbəb: —',
  );
  expect(chipTitle('Sİ-019', t('fieldWork.flags.dose'))).toBe(
    'Doza kənarı (±20%): Topaz 100 EC +900% · səbəb: Zərərverici sıxlığına görə güclü doza',
  );
});

test.each(['operator@shoomla.az', 'aqronom@shoomla.az', 'baxis@shoomla.az'])(
  'B-17: %s reads the same figures',
  async (email) => {
    serveNormTotals();
    const dialog = await openEntry(email, 'Sİ-009');
    expect(normBlock(dialog).rows).toEqual(SI009);
  },
);

test('B-18: a completion below the norm and off the dose stores the figures at once', async () => {
  serveNormTotals();
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  // Sİ-011: a two-head Budama on f1k4; 1 cərgə in all is far below the seed's median.
  const done = await fieldWorkApi.complete(byDoc('Sİ-011').id, {
    farmId: 'f1',
    actualMilli: 1_000,
    belowNormReason: 'yağış düşdü',
    attendeeIds: [],
    wageStatus: 'PAYABLE',
    assignedById: 'emp-f1-1',
  });
  // The backend's flag (openapi `BelowNormResponseDTO`, BW8g1) with the BR-29 extras (AN-163).
  const norm = done.belowNorm!;
  expect(norm).toMatchObject({
    reason: 'yağış düşdü',
    heads: 2,
    unit: 'cərgə',
    isHarvest: false,
    perHeadMilli: 500,
    actualTotalMilli: 1_000,
    source: 'MEDIAN',
    thresholdPct: 20,
  });
  expect(norm.sampleSize).toBeGreaterThanOrEqual(5);
  expect(norm.normTotalMilli).toBe(norm.medianPerHeadMilli * 2);
  expect(norm.shortfallMilli).toBe((norm.normTotalMilli ?? 0) - 1_000);
  expect(norm.shortfallPct).toBe(
    Math.round(((norm.medianPerHeadMilli - 500) * 100) / norm.medianPerHeadMilli),
  );
  // Sİ-014: 0,5 L Topaz in 1000 L = 50 ml/100L against 40 (+25 %), four tanks (P:15242 `tankN`).
  const spray = await fieldWorkApi.complete(byDoc('Sİ-014').id, {
    farmId: 'f1',
    actualMilli: 44_000,
    materials: [{ materialId: 'mat-f1-topaz', quantityMilli: 500 }],
    solutionMilli: 1_000_000,
    tankCount: 4,
    doseReason: 'Güclü sirayət',
    // No recommendation is linked to Sİ-014 (owner Q713 a, AV1).
    agronomyReason: 'Təcili sirayət',
    attendeeIds: [],
    wageStatus: 'PAYABLE',
    assignedById: 'emp-f1-1',
  });
  expect(spray.doseDeviation).toEqual({
    reason: 'Güclü sirayət',
    thresholdPct: 20,
    items: [
      {
        materialId: 'mat-f1-topaz',
        doseUnit: 'ML_PER_100L',
        actualMilli: 50_000,
        normMilli: 40_000,
        pct: 25,
      },
    ],
  });
  expect(spray.tankCount).toBe(4);
  const dialog = await openEntry('sahib@shoomla.az', 'Sİ-014');
  expect(doseLine(dialog)).toBe(
    'Doza kənarı (±20% hədd): Topaz 100 EC — fakt 50 vs norma 40 ml/100L (+25%) · səbəb: Güclü sirayət · işçi ' +
      `məhlul 1${NB}000 L · 4 çən`,
  );
});
