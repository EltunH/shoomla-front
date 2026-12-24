// S3 RS4a (inventory docs/inventory/drafts/registry-settings-rs4a.md S-1 .. S-33): Reyestr › «Tənzimləmələr», the tab
// frame, the save mechanics and the sections «Bağ & Torpaq defaultları», «Aqro nəzarət hədləri», «Xəbərdarlıq
// hədləri». Built on the «Tövsiyəm» line of owner Q336 a («Bütün bağlar» view only, «Bağ seçin — hər bağın öz
// dəyəri»), Q337 a (per-field input rules, empty = the default), Q338 a (save on blur / Enter / ✓ only on a change),
// Q339 b (fuel and window disabled «tezliklə»), Q340 b (BW4: the Sahib writes, Menecer, Mühasib and Baxış read), Q341 a (the
// chosen option as text). Every setting is per orchard (owner §30, 3.16-cross-cutting.md:43); the backend validates
// and derives every reader's figure (3.16:58, :89-94).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { FARM_SETTINGS, USERS } from '@/mocks/fixtures';
import { headsOf, normCheck } from '@/mocks/handlers/fieldWork';
import { doseCheck } from '@/mocks/materials';
import { issueSession } from '@/mocks/session';
import { tenureCard } from '@/mocks/tenure';
import { db } from '@/mocks/db';
import { env } from '@/shared/config/env';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const PATH = '/registry/config';
const ALL_FARMS_TEXT = 'Bağ seçin — hər bağın öz dəyəri';

async function api(email: string, path: string, init: RequestInit = {}) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
  });
  const json = (await response.json()) as {
    data?: Record<string, unknown>;
    error?: { details?: { field?: string } };
  };
  return { status: response.status, json };
}
const patch = (email: string, body: object) =>
  api(email, '/farm-settings', { method: 'PATCH', body: JSON.stringify(body) });

function countPatches() {
  const bodies: Record<string, unknown>[] = [];
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'PATCH' && new URL(request.url).pathname === '/v1/farm-settings')
      void request
        .clone()
        .json()
        .then((body: Record<string, unknown>) => bodies.push(body));
  });
  return bodies;
}

async function openSettings(email = 'sahib@shoomla.az', farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  const view = renderApp(PATH);
  await screen.findByRole('heading', { name: 'Bağ & Torpaq defaultları' });
  return view;
}
const field = (label: string) => screen.getByRole('textbox', { name: label });
const LEASE = 'İcarə bitmə xəbərdarlığı (gün)';
const ROW = 'Cərgə arası məsafə (m)';
const DOSE = 'Doza kənarlaşma həddi (±%)';
const NORM = 'Norma kənarlaşma həddi (%)';

describe('RS4a tab and frame (S-1 .. S-5, S-13, S-14)', () => {
  test('title, no subtitle (LT REG-1), sections in order, no primary and no search', async () => {
    await openSettings();
    const title = screen.getByRole('heading', { level: 1, name: 'Tənzimləmələr' });
    expect(title.parentElement!.querySelector('p')).toBeNull();
    const heads = screen.getAllByRole('heading', { level: 2 }).map((head) => head.textContent);
    expect(heads.filter((head) => head !== 'Əmək & Ödəniş')).toEqual([
      'Bağ & Torpaq defaultları',
      'Aqro nəzarət hədləri',
      'Xəbərdarlıq hədləri',
    ]);
    // No list card and no list search (the header's global search stays).
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByLabelText(t('registry.searchLabel'))).toBeNull();
    expect(screen.queryByText(t('common.readOnlyRole'))).toBeNull();
  });

  test('the «Sistem» sub-nav has «Tənzimləmələr» for every Registry reader; the users tab stays the Sahib’s', async () => {
    await openSettings('muhasib@shoomla.az');
    const nav = screen.getAllByRole('link', { name: 'Tənzimləmələr' });
    expect(nav.length).toBeGreaterThan(0);
    expect(screen.queryByRole('link', { name: 'Sistem girişi & Rollar' })).toBeNull();
    const select = screen.getByLabelText(t('registry.sectionSelect'));
    expect(within(select).getAllByRole('option').at(-1)?.textContent).toBe('Tənzimləmələr');
  });

  test('Mühasib reads: banner, no inputs, values as text, the chosen window as text (Q340 b, Q341 a)', async () => {
    await openSettings('muhasib@shoomla.az');
    expect(screen.getByText(t('registry.settings.readOnly'))).toBeTruthy();
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
    expect(screen.queryAllByRole('button', { pressed: true })).toHaveLength(0);
    expect(screen.getByText('Kənd tərəfi')).toBeTruthy();
    expect(screen.getByText('2,2')).toBeTruthy();
    expect(screen.getByText('180')).toBeTruthy();
    expect(screen.getByText('Son 7 gün')).toBeTruthy();
    expect(screen.getByText('default: Kvartal')).toBeTruthy();
  });

  test('Menecer reads by default (Q340 b, BW4)', async () => {
    await openSettings('menecer@shoomla.az');
    expect(screen.queryByRole('textbox', { name: LEASE })).toBeNull();
    expect(screen.getByText(t('registry.settings.readOnly'))).toBeTruthy();
  });

  test('«Bütün bağlar» is view only: every row «Bağ seçin — hər bağın öz dəyəri» (Q336 a)', async () => {
    useFarmScopeStore.setState({ selection: 'all' });
    signInAs('teskilat@shoomla.az');
    renderApp(PATH);
    await screen.findByRole('heading', { name: 'Bağ & Torpaq defaultları' });
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
    expect(screen.getAllByText(ALL_FARMS_TEXT).length).toBeGreaterThanOrEqual(11);
  });
});

describe('RS4a number rows (S-6 .. S-11, Q337 a, Q338 a)', () => {
  test('values and placeholders of the orchard; the start point label carries the term (Q138 a)', async () => {
    await openSettings('sahib@shoomla.az', 'f2');
    expect(screen.getByRole('textbox', { name: 'Parsel başlanğıc nöqtəsi' })).toHaveProperty(
      'value',
      'Yol tərəfi',
    );
    expect(field(ROW)).toHaveProperty('value', '2');
    expect(field(LEASE)).toHaveProperty('value', '180');
    expect(field(LEASE).getAttribute('placeholder')).toBe('180');
    expect(field('Kənar tara xəbərdarlığı (gün)')).toHaveProperty('value', '30');
    expect(field('Saxlama lotu xəbərdarlığı (gün) — DEFAULT')).toHaveProperty('value', '90');
  });

  test('a change saves on blur: one PATCH, toast, ✓ gone; the stored value comes back', async () => {
    const bodies = countPatches();
    await openSettings();
    fireEvent.change(field(LEASE), { target: { value: '200' } });
    expect(screen.getByRole('button', { name: `Yadda saxla: ${LEASE}` })).toBeTruthy();
    fireEvent.blur(field(LEASE));
    expect(await screen.findByText('Yadda saxlanıldı')).toBeTruthy();
    await waitFor(() => expect(field(LEASE)).toHaveProperty('value', '200'));
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toMatchObject({ farmId: 'f1', leaseWarnDays: 200 });
    expect(screen.queryByRole('button', { name: `Yadda saxla: ${LEASE}` })).toBeNull();
    expect(FARM_SETTINGS.f1?.leaseWarnDays).toBe(200);
  });

  test('no change sends nothing: focus + blur, and the same value typed again', async () => {
    const bodies = countPatches();
    await openSettings();
    fireEvent.focus(field(LEASE));
    fireEvent.blur(field(LEASE));
    fireEvent.change(field(LEASE), { target: { value: '180' } });
    fireEvent.blur(field(LEASE));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(bodies).toHaveLength(0);
    expect(screen.queryByText('Yadda saxlanıldı')).toBeNull();
  });

  test('Enter saves; the ✓ saves once on a double click', async () => {
    const bodies = countPatches();
    await openSettings();
    fireEvent.change(field(LEASE), { target: { value: '150' } });
    fireEvent.keyDown(field(LEASE), { key: 'Enter' });
    await screen.findByText('Yadda saxlanıldı');
    fireEvent.change(field('Kənar tara xəbərdarlığı (gün)'), { target: { value: '45' } });
    const ok = screen.getByRole('button', { name: 'Yadda saxla: Kənar tara xəbərdarlığı (gün)' });
    fireEvent.click(ok);
    fireEvent.click(ok);
    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies[1]).toMatchObject({ taraWarnDays: 45 });
  });

  // BW8d3 (owner Q516 a): the backend has no reset for the lease days, so an emptied field is a field error.
  test('empty lease days: a field error, nothing sent (no reset to the default on the backend)', async () => {
    FARM_SETTINGS.f1!.leaseWarnDays = 90;
    const bodies = countPatches();
    await openSettings();
    expect(field(LEASE)).toHaveProperty('value', '90');
    fireEvent.change(field(LEASE), { target: { value: '  ' } });
    fireEvent.blur(field(LEASE));
    expect(await screen.findByText(t('validation.required'))).toBeTruthy();
    expect(field(LEASE).getAttribute('aria-invalid')).toBe('true');
    expect(bodies).toHaveLength(0);
  });

  test.each([
    // BW8d3: the lease days have the backend's range 1..366 (openapi `UpdateFarmSettingsRequestDTO`).
    [LEASE, '0', '1–366 arası tam ədəd yazın.'],
    [LEASE, '-3', '1–366 arası tam ədəd yazın.'],
    [LEASE, 'abc', '1–366 arası tam ədəd yazın.'],
    [LEASE, '12.5', '1–366 arası tam ədəd yazın.'],
    [DOSE, '1001', '1–1000 arası tam ədəd yazın.'],
    [NORM, '100', '1–99 arası tam ədəd yazın.'],
    [NORM, '0', '1–99 arası tam ədəd yazın.'],
    [ROW, '0', '0,01–100 arası rəqəm yazın (ən çox 2 onluq).'],
    [ROW, '2,255', '0,01–100 arası rəqəm yazın (ən çox 2 onluq).'],
    // Sync A2 F7: the backend's maximums.
    [ROW, '100,01', '0,01–100 arası rəqəm yazın (ən çox 2 onluq).'],
    ['Kənar tara xəbərdarlığı (gün)', '367', '1–366 arası tam ədəd yazın.'],
    ['Saxlama lotu xəbərdarlığı (gün) — DEFAULT', '367', '1–366 arası tam ədəd yazın.'],
  ])('%s «%s» is an inline error, nothing sent', async (label, value, error) => {
    const bodies = countPatches();
    await openSettings();
    fireEvent.change(field(label), { target: { value } });
    fireEvent.blur(field(label));
    expect(await screen.findByText(error)).toBeTruthy();
    expect(field(label).getAttribute('aria-invalid')).toBe('true');
    expect(bodies).toHaveLength(0);
  });

  test.each([
    [ROW, 'defaultRowSpacingCm', 300, '2,2'],
    ['Kənar tara xəbərdarlığı (gün)', 'taraWarnDays', 45, '30'],
    ['Saxlama lotu xəbərdarlığı (gün) — DEFAULT', 'lotWarnDays', 45, '90'],
  ] as const)(
    'sync A2 F7: «%s» emptied sends null and shows the default',
    async (label, key, stored, shown) => {
      Object.assign(FARM_SETTINGS.f1!, { [key]: stored });
      const bodies = countPatches();
      await openSettings();
      fireEvent.change(field(label), { target: { value: '' } });
      fireEvent.blur(field(label));
      await waitFor(() => expect(field(label)).toHaveProperty('value', shown));
      expect(bodies).toEqual([expect.objectContaining({ [key]: null })]);
    },
  );

  test('sync A2 F7: the start point takes 200 characters, a level name 60', async () => {
    await openSettings();
    expect(field('Kvartal başlanğıc nöqtəsi')).toHaveProperty('maxLength', 200);
    expect(field('2-ci səviyyənin adı')).toHaveProperty('maxLength', 60);
  });

  test('row spacing in metres with a comma or a dot; stored as cm', async () => {
    const bodies = countPatches();
    await openSettings();
    fireEvent.change(field(ROW), { target: { value: '3.8' } });
    fireEvent.blur(field(ROW));
    await waitFor(() => expect(field(ROW)).toHaveProperty('value', '3,8'));
    expect(bodies[0]).toMatchObject({ defaultRowSpacingCm: 380 });
  });

  test('dose and norm per orchard: Quba «15» leaves Şamaxı at 20', async () => {
    await openSettings();
    fireEvent.change(field(DOSE), { target: { value: '15' } });
    fireEvent.blur(field(DOSE));
    await screen.findByText('Yadda saxlanıldı');
    expect(FARM_SETTINGS.f1?.dosePct).toBe(15);
    expect(FARM_SETTINGS.f2?.dosePct ?? null).toBeNull();
  });

  test('a failed save shows the error under the field and keeps the ✓', async () => {
    server.use(
      http.patch(`${v1}/farm-settings`, () =>
        HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 }),
      ),
    );
    await openSettings();
    fireEvent.change(field(LEASE), { target: { value: '200' } });
    fireEvent.blur(field(LEASE));
    await waitFor(() => expect(field(LEASE).getAttribute('aria-invalid')).toBe('true'));
    expect(screen.getByRole('button', { name: `Yadda saxla: ${LEASE}` })).toHaveProperty(
      'disabled',
      false,
    );
  });

  test('fuel is live since Texnika reads it (AM5); the window is live since Xəbərdarlıqlar reads it (Q339 b, BF2a)', async () => {
    await openSettings();
    expect(field('Yanacaq sayım toleransı (%)')).toHaveProperty('disabled', false);
    expect(field('Yanacaq sayım toleransı (%)')).toHaveProperty('value', '2');
    const window = screen.getByRole('group', { name: 'Norma-altı siqnal pəncərəsi' });
    expect(
      within(window).getByRole('button', { name: 'Son 7 gün' }).getAttribute('aria-pressed'),
    ).toBe('true');
    fireEvent.click(within(window).getByRole('button', { name: 'Son 30 gün' }));
    await waitFor(() => expect(FARM_SETTINGS.f1?.belowNormWindowDays).toBe(30));
  });
});

describe('RS4a level names (S-17 .. S-19, Q338 a)', () => {
  test('chip «Parsel» saves at once and renames the titles; the same chip again sends nothing', async () => {
    const bodies = countPatches();
    await openSettings();
    const level2 = screen.getByRole('group', { name: '2-ci səviyyənin adı' });
    expect(
      within(level2).getByRole('button', { name: 'Kvartal' }).getAttribute('aria-pressed'),
    ).toBe('true');
    fireEvent.click(within(level2).getByRole('button', { name: 'Parsel' }));
    await screen.findByText('Yadda saxlanıldı');
    await screen.findByRole('textbox', { name: 'Parsel başlanğıc nöqtəsi' });
    fireEvent.click(within(level2).getByRole('button', { name: 'Parsel' }));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(bodies).toEqual([expect.objectContaining({ terminologyL2: 'Parsel' })]);
  });

  test('typed «Sahə» saves on blur, trimmed; blank goes back to the base name', async () => {
    const bodies = countPatches();
    await openSettings();
    const input = field('2-ci səviyyənin adı');
    fireEvent.change(input, { target: { value: '  Sahə ' } });
    fireEvent.blur(input);
    await screen.findByRole('textbox', { name: 'Sahə başlanğıc nöqtəsi' });
    fireEvent.change(field('2-ci səviyyənin adı'), { target: { value: ' ' } });
    fireEvent.blur(field('2-ci səviyyənin adı'));
    await screen.findByRole('textbox', { name: 'Kvartal başlanğıc nöqtəsi' });
    expect(bodies.map((body) => body.terminologyL2)).toEqual(['Sahə', null]);
    expect(screen.getByText('default: Kvartal')).toBeTruthy();
  });
});

describe('RS4a mock backend (AN-269 .. AN-272)', () => {
  test('GET carries the effective value and the defaults', async () => {
    const { json } = await api('baxis@shoomla.az', '/farm-settings?farmId=f1');
    expect(json.data).toMatchObject({
      dosePct: 20,
      normPct: 20,
      leaseWarnDays: 180,
      taraWarnDays: 30,
      fuelTolPct: 2,
      lotWarnDays: 90,
      belowNormWindowDays: 7,
      defaults: { defaultRowSpacingCm: 220, dosePct: 20 },
    });
  });

  test('PATCH: the Sahib only (Q340 b, BW4), the token, every field rule; null refused on a backend field', async () => {
    const updatedAt = FARM_SETTINGS.f1!.updatedAt;
    expect(
      (await patch('muhasib@shoomla.az', { farmId: 'f1', updatedAt, leaseWarnDays: 9 })).status,
    ).toBe(403);
    expect(
      (await patch('menecer@shoomla.az', { farmId: 'f1', updatedAt, leaseWarnDays: 9 })).status,
    ).toBe(403);
    expect(
      (await patch('sahib@shoomla.az', { farmId: 'f1', updatedAt: 'x', leaseWarnDays: 9 })).status,
    ).toBe(409);
    for (const [key, value] of [
      ['leaseWarnDays', 0],
      ['taraWarnDays', 1.5],
      ['lotWarnDays', -1],
      ['dosePct', 1001],
      ['normPct', 100],
      ['fuelTolPct', 101],
      ['fuelTolPct', 1.5],
      ['leaseWarnDays', 367],
      ['defaultRowSpacingCm', 0],
      ['belowNormWindowDays', 3],
      // BW8d3: the backend's names (`wagePayWeekday`, `wagePayPeriod`).
      ['wagePayWeekday', 7],
      ['wagePayPeriod', 'DAILY'],
    ] as const) {
      const result = await patch('sahib@shoomla.az', { farmId: 'f1', updatedAt, [key]: value });
      expect([key, result.status, result.json.error?.details?.field]).toEqual([key, 422, key]);
    }
    const saved = await patch('sahib@shoomla.az', { farmId: 'f1', updatedAt, normPct: 30 });
    expect(saved.status).toBe(200);
    expect(saved.json.data).toMatchObject({ normPct: 30 });
    // BW8d3 (owner Q516 a): a backend field is never null (was: null = back to the default).
    const back = await patch('sahib@shoomla.az', {
      farmId: 'f1',
      updatedAt: saved.json.data?.updatedAt,
      normPct: null,
    });
    expect([back.status, back.json.error?.details?.field]).toEqual([422, 'normPct']);
    // A pending setting (AN-269, owner Q515 a) still goes back to its default on null.
    const tara = await patch('sahib@shoomla.az', {
      farmId: 'f1',
      updatedAt: saved.json.data?.updatedAt,
      taraWarnDays: null,
    });
    expect(tara.json.data).toMatchObject({ taraWarnDays: 30 });
  });

  test('readers follow the orchard’s setting: dose limit, norm check, lease banner, tara warning, lot default', async () => {
    FARM_SETTINGS.f2!.dosePct = 35;
    expect(
      doseCheck([], { solutionMilli: 0, tankCount: 0, areaM2: 0, areaScope: 'ROWS', farmId: 'f2' })
        .thresholdPct,
    ).toBe(35);
    // 10 % below the norm: below with a 5 % threshold, not with the default 20 %.
    const entry = db.workEntries.find((item) => headsOf(item) > 0 && normCheck(item, 0) !== null)!;
    const median = normCheck(entry, 0)!.medianMilli;
    const tenBelow = Math.floor(median * 0.9) * headsOf(entry);
    expect(normCheck(entry, tenBelow)!.belowNorm).toBe(false);
    FARM_SETTINGS[entry.farmId]!.normPct = 5;
    expect(normCheck(entry, tenBelow)!.belowNorm).toBe(true);
    // The lease banner: the first lease of f1 that ends in the future.
    const lease = [...db.tenures.entries()].find(
      ([, row]) => row.leaseEnd && row.leaseEnd > '2026-12-31',
    )!;
    const parcelId = lease[0];
    const farmId = db.parcels.find((parcel) => parcel.id === parcelId)!.farmId;
    const days = tenureCard(parcelId).remainingDays!;
    FARM_SETTINGS[farmId]!.leaseWarnDays = days + 1;
    expect(tenureCard(parcelId).banner).toBe('EXPIRING');
    FARM_SETTINGS[farmId]!.leaseWarnDays = days;
    expect(tenureCard(parcelId).banner).toBeNull();
    // Lot default.
    FARM_SETTINGS.f1!.lotWarnDays = 45;
    const options = await api('sahib@shoomla.az', '/finance/storage-lots/options?farmId=f1');
    expect(options.json.data).toMatchObject({ defaultWarnDays: 45 });
    // Tara: a party row older than the setting is flagged.
    FARM_SETTINGS.f1!.taraWarnDays = 1;
    const tara = await api('sahib@shoomla.az', '/tara/balances?farmId=f1');
    // BW8h5: flat `TaraBalanceResponseDTO` rows; a party row carries the BR-52 age extras.
    const rows = tara.json.data as unknown as {
      partyId: string | null;
      ageDays?: number | null;
      isWarn?: boolean;
    }[];
    const aged = rows.filter((row) => row.partyId !== null && (row.ageDays ?? 0) > 1);
    expect(aged.length).toBeGreaterThan(0);
    expect(aged.every((row) => row.isWarn)).toBe(true);
  });
});
