// Group BW8e, sub-slice BW8e2 (docs/inventory/drafts/bw8e-land-tenure.md «BW8e2», rows E2-1 .. E2-16): the tenure card,
// the lease schedule and the tenure write move to the backend contract (api/openapi.json at 82533ed:
// `ParcelTenureResponseDTO`, `LeaseScheduleResponseDTO`, `UpdateParcelTenureRequestDTO`, `ParcelTenureFieldsDTO`). The
// contract area is `contractAreaM2` (Z-21 3 b; an empty or «0» area is null, D-e4), the landowner's name comes with the
// card (`ownerName`, no `/parties` join), the schedule answers its basis and both areas, and the refusals name their
// rule and field. A share lease keeps its fee and schedule (owner OQ-8 a, Q523 a: the mock saves them, BR-38).
import { screen, waitFor, within } from '@testing-library/react';
import i18n, { type ParseKeys } from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import type { z } from 'zod';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { toFormValues, toTenureFields } from '@/features/land/parcelFields';
import type { leaseScheduleSchema, parcelTenureSchema } from '@/features/land/schemas';
import { wizardErrorOf } from '@/features/land/wizardErrors';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
import { STAMP, USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { ApiError } from '@/shared/api';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

type TenureDto = ApiSchemas['ParcelTenureResponseDTO'];
type ScheduleDto = ApiSchemas['LeaseScheduleResponseDTO'];

// The backend's answers parse: every key they send fits the schema, none the schema requires is missing.
expectTypeOf<TenureDto>().toExtend<z.input<typeof parcelTenureSchema>>();
expectTypeOf<ScheduleDto>().toExtend<z.input<typeof leaseScheduleSchema>>();

const TENURE_KEYS = [
  'areaBasis',
  'areaM2',
  'banner',
  'contractAreaDiff',
  'contractAreaM2',
  'contractNo',
  'farmId',
  'leaseEnd',
  'leaseFee',
  'leasePay',
  'leaseStart',
  'ownerName',
  'ownerPartyId',
  'parcelId',
  'remainingDays',
  'tenure',
  'updatedAt',
];
const SCHEDULE_KEYS = [
  'annualAmount',
  'areaBasis',
  'areaM2',
  'contractAreaDiff',
  'contractAreaM2',
  'installments',
  'leaseFee',
  'leasePay',
  'leaseStart',
  'parcelId',
  'tenure',
];
/** `ParcelTenureFieldsDTO` (the nested `tenure` of a create). */
const SEGMENT_KEYS = [
  'contractAreaM2',
  'contractNo',
  'leaseEnd',
  'leaseFee',
  'leasePay',
  'leaseStart',
  'ownerPartyId',
  'tenure',
];
/** `UpdateParcelTenureRequestDTO`. */
const PATCH_KEYS = [...SEGMENT_KEYS, 'farmId', 'updatedAt'].toSorted();

/** f1k2 (Quba, İcarə, Quba Bələdiyyəsi, 120 ₼/ha/il) exactly as the backend answers it. */
const LEASE_CARD: TenureDto = {
  parcelId: 'f1k2',
  farmId: 'f1',
  tenure: 'LEASE',
  ownerPartyId: 'pty-l-01',
  ownerName: 'Quba Bələdiyyəsi',
  leaseFee: 12_000,
  leasePay: 'ANNUAL',
  contractNo: null,
  leaseStart: '2021-03-01',
  leaseEnd: '2031-03-01',
  areaM2: 39_600,
  contractAreaM2: null,
  areaBasis: 'SYSTEM',
  contractAreaDiff: false,
  remainingDays: 1561,
  banner: null,
  updatedAt: STAMP,
};
const SCHEDULE: ScheduleDto = {
  parcelId: 'f1k2',
  tenure: 'LEASE',
  areaM2: 39_600,
  contractAreaM2: null,
  areaBasis: 'SYSTEM',
  contractAreaDiff: false,
  leaseFee: 12_000,
  leasePay: 'ANNUAL',
  leaseStart: '2021-03-01',
  annualAmount: 47_520,
  installments: [{ dueDate: '2021-03-01', amount: 47_520 }],
};

/** The card and the schedule of `parcelId` answer these bodies; every other parcel falls through to the mock. */
function serveLease(parcelId: string, card: TenureDto, schedule: ScheduleDto = SCHEDULE) {
  server.use(
    http.get(`${v1}/parcels/:id/tenure`, ({ params }) =>
      params.id === parcelId ? HttpResponse.json({ data: card }) : undefined,
    ),
    http.get(`${v1}/parcels/:id/lease-schedule`, ({ params }) =>
      params.id === parcelId ? HttpResponse.json({ data: schedule }) : undefined,
    ),
  );
}

/** Every request of `method` whose path ends with `suffix`, from now to the end of the test. */
function requests(method: string, suffix: string) {
  const seen: { url: URL; body: Promise<unknown> }[] = [];
  const on = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (request.method !== method || !url.pathname.endsWith(suffix)) return;
    seen.push({
      url,
      body: method === 'GET' ? Promise.resolve(null) : request.clone().json(),
    });
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}
const keysOf = (body: unknown) => Object.keys(body as object).toSorted();

async function call(email: string, method: string, path: string, body?: object) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json = (await response.json().catch(() => null)) as {
    data?: Record<string, unknown>;
    error?: { code: string; rule?: string; details?: unknown };
  } | null;
  return { status: response.status, json };
}

function openParcel(id: string, selection = 'f1', email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(ROUTES.parcel(id));
}
/** The detail cell under a label (`Attribute`: dt + dd). */
const cell = async (label: string) => {
  const term = await screen.findByText(label, { selector: 'dt' });
  const value = term.nextElementSibling;
  if (!(value instanceof HTMLElement)) throw new Error(`no value for ${label}`);
  return value;
};
const LEASE = 'İcarə şərtləri';
const TENURE = 'Mülkiyyət';

type User = ReturnType<typeof renderApp>['user'];
/** The wizard's primary waits for the backend preview and its 400 ms click lock (land.test.tsx). */
async function clickPrimary(user: User, drawer: HTMLElement, name: string) {
  const button = within(drawer).getByRole('button', { name });
  await waitFor(() => expect(button).toBeEnabled());
  await new Promise((resolve) => setTimeout(resolve, 450));
  await user.click(button);
}
const next = (user: User, drawer: HTMLElement) => clickPrimary(user, drawer, t('land.wizard.next'));
const field = (drawer: HTMLElement, key: ParseKeys) =>
  within(drawer).getByLabelText(t(key), { exact: false });

/** The edit wizard of a kvartal, on step 1 «Yer». */
async function openEdit(id: string, selection = 'f1') {
  const view = openParcel(id, selection);
  await view.user.click(await screen.findByRole('button', { name: t('land.detail.edit') }));
  const drawer = await screen.findByRole('dialog');
  return { ...view, drawer };
}
/** Steps 2 .. 4 unchanged, then «Yadda saxla». */
async function saveEdit(user: User, drawer: HTMLElement) {
  await next(user, drawer);
  await next(user, drawer);
  await next(user, drawer);
  await clickPrimary(user, drawer, t('common.actions.save'));
}
async function retype(user: User, input: HTMLElement, text: string) {
  await user.clear(input);
  if (text) await user.type(input, text);
}

/** The create wizard with «Alma», one group of 10 × 100 m, then `fill` on step 1. */
async function createParcel(fill: (user: User, drawer: HTMLElement) => Promise<void>) {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: 'f1' });
  const view = renderApp(MODULE_PATHS.orchards);
  await screen.findByRole('table');
  await view.user.click(screen.getByRole('button', { name: t('land.add', { term: 'Kvartal' }) }));
  const drawer = await screen.findByRole('dialog');
  await view.user.click(field(drawer, 'land.wizard.product'));
  await view.user.click(await within(drawer).findByRole('option', { name: 'Alma' }));
  await fill(view.user, drawer);
  await next(view.user, drawer);
  await view.user.type(field(drawer, 'land.wizard.rowCount'), '10');
  await view.user.type(field(drawer, 'land.wizard.length'), '100');
  await next(view.user, drawer);
  await next(view.user, drawer);
  await clickPrimary(view.user, drawer, t('land.wizard.create', BASE_TERMS));
  return { ...view, drawer };
}
const chooseLease = async (user: User, drawer: HTMLElement, kind = 'LEASE') => {
  await user.selectOptions(field(drawer, 'land.wizard.tenure'), kind);
  await user.selectOptions(field(drawer, 'land.wizard.owner'), 'Quba Bələdiyyəsi');
};

describe('E2-1 .. E2-7 the tenure card and the lease schedule', () => {
  test('E2-1 the card exactly as ParcelTenureResponseDTO parses; the mock answers the DTO keys', async () => {
    serveLease('f1k2', LEASE_CARD);
    const { queryClient } = openParcel('f1k2');
    await waitFor(async () =>
      expect(await cell(LEASE)).toHaveTextContent(/^120 ₼\/ha\/il · illik ≈ 475 ₼/),
    );
    const failed = queryClient
      .getQueryCache()
      .findAll()
      .map((query) => (query.state.error as { code?: string } | null)?.code)
      .filter((code) => code === 'CONTRACT');
    expect(failed).toEqual([]);

    const card = await call('sahib@shoomla.az', 'GET', '/parcels/f2k1/tenure?farmId=f2');
    expect(card.status).toBe(200);
    expect(keysOf(card.json?.data)).toEqual(TENURE_KEYS);
    expect(card.json?.data).toMatchObject({
      parcelId: 'f2k1',
      farmId: 'f2',
      ownerName: 'Şamaxı Bələdiyyəsi',
      contractAreaM2: 56_000,
      areaBasis: 'CONTRACT',
      contractAreaDiff: true,
    });
    const schedule = await call(
      'sahib@shoomla.az',
      'GET',
      '/parcels/f2k1/lease-schedule?farmId=f2',
    );
    expect(keysOf(schedule.json?.data)).toEqual(SCHEDULE_KEYS);
  });

  test('E2-2 the «Mülkiyyət» cell names the landowner from `ownerName`, with no `/parties` read', async () => {
    const parties = requests('GET', '/v1/parties');
    serveLease('f1k2', { ...LEASE_CARD, ownerName: 'Arif Qasımov' });
    openParcel('f1k2');
    await waitFor(async () =>
      expect(await cell(TENURE)).toHaveTextContent(
        t('land.tenure.value', { type: t('land.tenure.types.LEASE'), owner: 'Arif Qasımov' }),
      ),
    );
    expect(parties).toEqual([]);
  });

  test('E2-2 a switched-off landowner is still named; the Aqronom reads it without the registry', async () => {
    db.parties.find((party) => party.id === 'pty-l-01')!.active = false;
    const parties = requests('GET', '/v1/parties');
    openParcel('f1k2', 'f1', 'aqronom@shoomla.az');
    await waitFor(async () =>
      expect(await cell(TENURE)).toHaveTextContent('İcarə — Quba Bələdiyyəsi'),
    );
    expect(parties).toEqual([]);
    // The Aqronom's landowner read was only for this cell (BW8c conflict 3): the registry is not its own now.
    const read = await call('aqronom@shoomla.az', 'GET', '/parties?farmId=f1&type=LANDOWNER');
    expect(read.status).toBe(403);
  });

  test('E2-3 an owned parcel without a segment: `updatedAt: null`, «Mülkiyyət», no lease terms', async () => {
    const card = await call('sahib@shoomla.az', 'GET', '/parcels/f1k1/tenure?farmId=f1');
    expect(card.json?.data).toMatchObject({
      tenure: 'OWNED',
      ownerName: null,
      contractAreaM2: null,
      areaBasis: 'SYSTEM',
      updatedAt: null,
      remainingDays: null,
      banner: null,
    });
    openParcel('f1k1');
    expect(await cell(TENURE)).toHaveTextContent(/^Mülkiyyət$/);
    expect(screen.queryByText(LEASE, { selector: 'dt' })).not.toBeInTheDocument();
  });

  test('E2-4 the annual part reads the backend basis: SYSTEM with `areaM2`', async () => {
    serveLease('f1k2', LEASE_CARD);
    openParcel('f1k2');
    await waitFor(async () =>
      expect(await cell(LEASE)).toHaveTextContent(
        /^120 ₼\/ha\/il · illik ≈ 475 ₼ \(sistem 3,96 ha\) · İllik · müqavilə: /,
      ),
    );
  });

  test('E2-4 the annual part reads the backend basis: CONTRACT with `contractAreaM2`', async () => {
    serveLease(
      'f1k2',
      { ...LEASE_CARD, contractAreaM2: 40_000, areaBasis: 'CONTRACT' },
      { ...SCHEDULE, contractAreaM2: 40_000, areaBasis: 'CONTRACT', annualAmount: 48_000 },
    );
    openParcel('f1k2');
    await waitFor(async () =>
      expect(await cell(LEASE)).toHaveTextContent(/ · illik ≈ 480 ₼ \(müqavilə 4 ha\) · /),
    );
  });

  test('E2-5 `contractAreaDiff`: the amber box with `contractAreaM2` and `areaM2`', async () => {
    serveLease(
      'f1k2',
      { ...LEASE_CARD, contractAreaM2: 50_000, areaBasis: 'CONTRACT', contractAreaDiff: true },
      {
        ...SCHEDULE,
        contractAreaM2: 50_000,
        areaBasis: 'CONTRACT',
        contractAreaDiff: true,
        annualAmount: 60_000,
      },
    );
    openParcel('f1k2');
    expect(
      await screen.findByText(t('land.tenure.areaMismatch', { contract: '5', system: '3,96' })),
    ).toBeInTheDocument();
  });

  test('E2-6 no fee: no annual part, «— haqq qeyd olunmayıb»; four installments parsed, not shown', async () => {
    serveLease(
      'f1k2',
      { ...LEASE_CARD, leaseFee: null, leasePay: 'QUARTERLY' },
      {
        ...SCHEDULE,
        leaseFee: null,
        leasePay: 'QUARTERLY',
        annualAmount: null,
        installments: [
          { dueDate: '2021-03-01', amount: 0 },
          { dueDate: '2021-06-01', amount: 0 },
          { dueDate: '2021-09-01', amount: 0 },
          { dueDate: '2021-12-01', amount: 0 },
        ],
      },
    );
    openParcel('f1k2');
    await waitFor(async () =>
      expect(await cell(LEASE)).toHaveTextContent(
        /^— haqq qeyd olunmayıb · Rüblük · müqavilə: 1 Mart 2021 → 1 Mart 2031$/,
      ),
    );
  });

  test('E2-6 the mock schedule: an amount whenever a fee is set (no start needed); installments by the backend rule', async () => {
    const lease = db.tenures.get('f1k2')!;
    db.tenures.set('f1k2', { ...lease, leaseStart: null });
    const noStart = await call('sahib@shoomla.az', 'GET', '/parcels/f1k2/lease-schedule?farmId=f1');
    expect(noStart.json?.data).toMatchObject({ annualAmount: 47_520, installments: [] });
    db.tenures.set('f1k2', { ...lease, leaseStart: '2025-11-30', leasePay: 'QUARTERLY' });
    const quarterly = await call(
      'sahib@shoomla.az',
      'GET',
      '/parcels/f1k2/lease-schedule?farmId=f1',
    );
    // 47 520 / 4 = 11 880 each; the dates from the anchor, the day cut to the month's last (BE addMonths).
    expect(quarterly.json?.data?.installments).toEqual([
      { dueDate: '2025-11-30', amount: 11_880 },
      { dueDate: '2026-02-28', amount: 11_880 },
      { dueDate: '2026-05-30', amount: 11_880 },
      { dueDate: '2026-08-30', amount: 11_880 },
    ]);
    db.tenures.set('f1k2', { ...lease, leaseFee: 12_013, leasePay: 'QUARTERLY' });
    const split = await call('sahib@shoomla.az', 'GET', '/parcels/f1k2/lease-schedule?farmId=f1');
    // 12 013 × 3,96 ha = 47 571,48 → 47 571 qəpik (half up); the 3 left over go one each to the first quarters.
    expect(split.json?.data?.annualAmount).toBe(47_571);
    expect(
      (split.json!.data!.installments as { amount: number }[]).map((item) => item.amount),
    ).toEqual([11_893, 11_893, 11_893, 11_892]);
  });

  test.each([
    ['EXPIRING', 12, () => t('land.tenure.expiring', { date: '1 Mart 2031', days: 12 })],
    ['EXPIRED', -3, () => t('land.tenure.expired', { date: '1 Mart 2031' })],
  ] as const)('E2-7 banner %s: the orange notice', async (banner, days, text) => {
    serveLease('f1k2', { ...LEASE_CARD, banner, remainingDays: days });
    openParcel('f1k2');
    expect(await screen.findByText(text())).toBeInTheDocument();
  });
});

describe('E2-8 .. E2-10 the tenure write', () => {
  test('E2-8 a changed fee: PATCH body keys exactly the openapi set, `contractAreaM2`, no `leaseAreaM2`', async () => {
    const patches = requests('PATCH', '/v1/parcels/f1k2/tenure');
    const { user, drawer } = await openEdit('f1k2');
    await retype(user, field(drawer, 'land.wizard.leaseFee'), '130');
    await saveEdit(user, drawer);
    await waitFor(() => expect(patches).toHaveLength(1));
    const body = (await patches[0]!.body) as Record<string, unknown>;
    expect(keysOf(body)).toEqual(PATCH_KEYS);
    expect(body).toMatchObject({
      farmId: 'f1',
      updatedAt: STAMP,
      tenure: 'LEASE',
      ownerPartyId: 'pty-l-01',
      leaseFee: 13_000,
      contractAreaM2: null,
    });
    expect([...patches[0]!.url.searchParams.keys()]).toEqual([]);
    expect(db.tenures.get('f1k2')?.leaseFee).toBe(13_000);
    expect(contractDrift.some((entry) => entry.op === 'PATCH /v1/parcels/{id}/tenure')).toBe(false);
  });

  test.each([
    ['2,5', 25_000],
    ['0', null],
    ['', null],
  ])('E2-9 contract area «%s» is sent as %s', (typed, expected) => {
    const values = {
      ...toFormValues(null, null, { farmId: 'f1', rowSpacingCm: null, startPoint: 'Kənd' }),
      tenure: 'LEASE' as const,
      ownerPartyId: 'pty-l-01',
      leaseArea: typed,
    };
    expect(toTenureFields(values).contractAreaM2).toBe(expected);
    expect(Object.keys(toTenureFields(values)).toSorted()).toEqual(SEGMENT_KEYS);
  });

  test('E2-9 the edit form reads the stored contract area back', async () => {
    db.tenures.set('f1k2', { ...db.tenures.get('f1k2')!, contractAreaM2: 25_000 });
    const { drawer } = await openEdit('f1k2');
    expect(field(drawer, 'land.wizard.leaseArea')).toHaveValue('2,5');
  });

  test('E2-10 a create with LEASE nests `tenure` with the ParcelTenureFieldsDTO keys (`contractAreaM2`)', async () => {
    const posts = requests('POST', '/v1/parcels');
    await createParcel(async (user, drawer) => {
      await chooseLease(user, drawer);
      await user.type(field(drawer, 'land.wizard.leaseFee'), '100');
      await user.type(field(drawer, 'land.wizard.leaseArea'), '2,5');
    });
    expect(await screen.findByText('İcarə — Quba Bələdiyyəsi')).toBeInTheDocument();
    expect(posts).toHaveLength(1);
    const body = (await posts[0]!.body) as { tenure: Record<string, unknown> };
    // The guard reads the top-level keys only: the nested segment is checked here.
    expect(keysOf(body.tenure)).toEqual(SEGMENT_KEYS);
    expect(body.tenure).toMatchObject({
      tenure: 'LEASE',
      leaseFee: 10_000,
      contractAreaM2: 25_000,
    });
  });

  test('E2-10 an owned create sends no `tenure`', async () => {
    const posts = requests('POST', '/v1/parcels');
    const { router } = await createParcel(() => Promise.resolve());
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/orchards\/prc-/));
    expect(posts).toHaveLength(1);
    expect(Object.keys((await posts[0]!.body) as object)).not.toContain('tenure');
  });
});

describe('E2-11 .. E2-15 refusals', () => {
  test('E2-11 the first edit of an owned parcel sends `updatedAt: null`', async () => {
    const patches = requests('PATCH', '/v1/parcels/f1k1/tenure');
    const { user, drawer } = await openEdit('f1k1');
    await chooseLease(user, drawer);
    await saveEdit(user, drawer);
    await waitFor(() => expect(patches).toHaveLength(1));
    expect(await patches[0]!.body).toMatchObject({ updatedAt: null, tenure: 'LEASE' });
    await waitFor(() => expect(db.tenures.get('f1k1')?.tenure).toBe('LEASE'));
  });

  test('E2-11 a segment written meanwhile: 409 → the stale toast and the card read again', async () => {
    const { user, drawer } = await openEdit('f1k1');
    await chooseLease(user, drawer);
    const reads = requests('GET', '/v1/parcels/f1k1/tenure');
    db.tenures.set('f1k1', { ...db.tenures.get('f1k2')!, updatedAt: STAMP });
    await saveEdit(user, drawer);
    expect(await screen.findByText(t('common.errors.stale'))).toBeVisible();
    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
  });

  test('E2-12 the chosen landowner switched off meanwhile: 3.10.5-fk → the error under «Torpaq sahibi»', async () => {
    const { user, drawer } = await openEdit('f1k1');
    await chooseLease(user, drawer);
    db.parties.find((party) => party.id === 'pty-l-01')!.active = false;
    await saveEdit(user, drawer);
    expect(await within(drawer).findByText(t('land.errors.owner'))).toBeInTheDocument();
    expect(field(drawer, 'land.wizard.owner')).toBeInTheDocument();
    expect(db.tenures.has('f1k1')).toBe(false);
  });

  test('E2-12 an unchanged landowner that was switched off since is accepted (checked only when changed)', async () => {
    db.parties.find((party) => party.id === 'pty-l-01')!.active = false;
    const { status } = await call('sahib@shoomla.az', 'PATCH', '/parcels/f1k2/tenure', {
      ...toTenureFields({
        ...toFormValues(null, null, { farmId: 'f1', rowSpacingCm: null, startPoint: 'x' }),
        tenure: 'LEASE',
        ownerPartyId: 'pty-l-01',
        leaseFee: '125',
      }),
      farmId: 'f1',
      updatedAt: STAMP,
    });
    expect(status).toBe(200);
  });

  test('E2-13 an end before the start past the form: 422 3.4.5-period on `leaseEnd` → the date error', async () => {
    const { status, json } = await call('sahib@shoomla.az', 'PATCH', '/parcels/f1k2/tenure', {
      tenure: 'LEASE',
      ownerPartyId: 'pty-l-01',
      leaseStart: '2026-05-01',
      leaseEnd: '2026-01-01',
      farmId: 'f1',
      updatedAt: STAMP,
    });
    expect(status).toBe(422);
    expect(json?.error).toMatchObject({ rule: '3.4.5-period', details: { field: 'leaseEnd' } });
    expect(
      wizardErrorOf(
        new ApiError({
          status: 422,
          code: 'VALIDATION',
          message: 'The lease cannot end before it starts',
          rule: '3.4.5-period',
          details: { field: 'leaseEnd' },
        }),
      ),
    ).toEqual({ kind: 'field', step: 0, field: 'leaseEnd', messageKey: 'validation.dateOrder' });
  });

  test('E2-14 a fee over 450 000 ₼: the DTO refusal on `leaseFee` → the amount error under the fee', async () => {
    const { user, drawer } = await openEdit('f1k2');
    await retype(user, field(drawer, 'land.wizard.leaseFee'), '450001');
    await saveEdit(user, drawer);
    expect(await within(drawer).findByText(t('land.errors.leaseAmount'))).toBeInTheDocument();
    expect(db.tenures.get('f1k2')?.leaseFee).toBe(12_000);
  });

  test.each([
    ['leaseFee', 'leaseFee'],
    ['contractAreaM2', 'leaseArea'],
    ['contractNo', 'contractNo'],
  ] as const)(
    'E2-14 3.4.5-amount on `%s` → the amount error on the form field %s',
    (sent, form) => {
      const error = new ApiError({
        status: 422,
        code: 'VALIDATION',
        message: 'Contract K-1’s yearly amount would pass what the register can show',
        rule: '3.4.5-amount',
        details: { field: sent },
      });
      expect(wizardErrorOf(error)).toEqual({
        kind: 'field',
        step: 0,
        field: form,
        messageKey: 'land.errors.leaseAmount',
      });
    },
  );

  test('E2-15 a pai with a fee 50 ₼, annual: fee and pay are sent and the mock saves them (Q523 a)', async () => {
    const patches = requests('PATCH', '/v1/parcels/f1k1/tenure');
    const { user, drawer } = await openEdit('f1k1');
    await chooseLease(user, drawer, 'SHARE_LEASE');
    await user.type(field(drawer, 'land.wizard.leaseFee'), '50');
    await saveEdit(user, drawer);
    await waitFor(() => expect(patches).toHaveLength(1));
    expect(await patches[0]!.body).toMatchObject({
      tenure: 'SHARE_LEASE',
      leaseFee: 5_000,
      leasePay: 'ANNUAL',
    });
    await waitFor(() => expect(db.tenures.get('f1k1')?.leaseFee).toBe(5_000));
  });

  test('E2-15 a pai without a fee sends no pay schedule (Q581)', async () => {
    const patches = requests('PATCH', '/v1/parcels/f1k1/tenure');
    const { user, drawer } = await openEdit('f1k1');
    await chooseLease(user, drawer, 'SHARE_LEASE');
    await saveEdit(user, drawer);
    await waitFor(() => expect(patches).toHaveLength(1));
    expect(await patches[0]!.body).toMatchObject({
      tenure: 'SHARE_LEASE',
      leaseFee: null,
      leasePay: null,
    });
  });

  test('E2-15 the real backend refuses the pai fee (3.4.4-1): the pai text under the fee', async () => {
    server.use(
      http.patch(`${v1}/parcels/f1k1/tenure`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION',
              message: 'leaseFee must be empty when the tenure is SHARE_LEASE',
              rule: '3.4.4-1',
              details: { field: 'leaseFee' },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const { user, drawer } = await openEdit('f1k1');
    await chooseLease(user, drawer, 'SHARE_LEASE');
    await user.type(field(drawer, 'land.wizard.leaseFee'), '50');
    await saveEdit(user, drawer);
    expect(await within(drawer).findByText(t('land.errors.shareLeaseMoney'))).toBeInTheDocument();
  });

  test('E2-15 the same refusal on a create writes no parcel and shows the pai text on step 1', async () => {
    server.use(
      http.post(`${v1}/parcels`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION',
              message: 'leasePay must be empty when the tenure is SHARE_LEASE',
              rule: '3.4.4-1',
              details: { field: 'leasePay' },
            },
          },
          { status: 422 },
        ),
      ),
    );
    const before = db.parcels.length;
    const { drawer } = await createParcel(async (user, wizard) => {
      await chooseLease(user, wizard, 'SHARE_LEASE');
      await user.type(field(wizard, 'land.wizard.leaseFee'), '50');
    });
    expect(await within(drawer).findByText(t('land.errors.shareLeaseMoney'))).toBeInTheDocument();
    expect(db.parcels).toHaveLength(before);
  });
});

describe('E2-16 rights and the query `farmId`', () => {
  test.each(['muhasib@shoomla.az', 'baxis@shoomla.az'])(
    'E2-16 %s reads the card, no edit',
    async (email) => {
      openParcel('f1k2', 'f1', email);
      await waitFor(async () =>
        expect(await cell(TENURE)).toHaveTextContent('İcarə — Quba Bələdiyyəsi'),
      );
      expect(screen.queryByRole('button', { name: t('land.detail.edit') })).toBeNull();
    },
  );

  test('E2-16 the Operator is refused the card and the schedule', async () => {
    for (const path of ['/parcels/f1k2/tenure?farmId=f1', '/parcels/f1k2/lease-schedule?farmId=f1'])
      expect((await call('operator@shoomla.az', 'GET', path)).status, path).toBe(403);
  });

  test('E2-16 the Aqronom gets 403 with `farmId` in the body; a query `farmId` is the guard’s 422', async () => {
    const write = { tenure: 'OWNED', farmId: 'f1', updatedAt: null };
    expect((await call('aqronom@shoomla.az', 'PATCH', '/parcels/f1k1/tenure', write)).status).toBe(
      403,
    );
    const query = await call('sahib@shoomla.az', 'PATCH', '/parcels/f1k1/tenure?farmId=f1', write);
    expect(query.status).toBe(422);
    expect(query.json?.error?.details).toEqual([
      { field: 'farmId', constraints: ['property farmId should not exist'] },
    ]);
  });

  test('E2-16 an owned segment with a lease field: 422 3.4.4-1 naming the first one sent', async () => {
    const { status, json } = await call('sahib@shoomla.az', 'PATCH', '/parcels/f1k1/tenure', {
      tenure: 'OWNED',
      contractAreaM2: 10_000,
      farmId: 'f1',
      updatedAt: null,
    });
    expect(status).toBe(422);
    expect(json?.error).toMatchObject({ rule: '3.4.4-1', details: { field: 'contractAreaM2' } });
  });
});
