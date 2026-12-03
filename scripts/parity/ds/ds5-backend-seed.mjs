// Group DS slice DS5: read (and, with `--create`, give) «Bu mövsüm yığım» and «Son əməliyyatlar» data on the local
// real backend (docs/process/REAL_BACKEND.md). As the seeded Owner on «Demo Bağı». Step 1 (this file without
// `--create`) only reads: the two dashboard routes and what a harvest needs (parcels, seasons, varieties, task types,
// plantings, work entries). One login only (the API throttles).
// Usage: node scripts/parity/ds/ds5-backend-seed.mjs [--create] [apiUrl]
const args = process.argv.slice(2);
const create = args.includes('--create');
const API = args.find((arg) => arg.startsWith('http')) ?? 'http://localhost:5000';
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

async function call(method, path, token, body) {
  const response = await fetch(`${API}/v1${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json = await response.json().catch(() => null);
  return { status: response.status, json };
}

const login = await call('POST', '/auth/login', null, { email: 'sahib@shoomla.az', password: 'demo1234' });
const token = login.json?.data?.accessToken;
if (!token) throw new Error(`login ${login.status} ${JSON.stringify(login.json).slice(0, 300)}`);
const me = await call('GET', '/auth/me', token);
const farmId = me.json?.data?.farms?.[0]?.id ?? me.json?.data?.farmIds?.[0];
show('farm', farmId);

const read = async (tag, path) => {
  const answer = await call('GET', path, token);
  show(tag, { status: answer.status, data: answer.json?.data ?? null, error: answer.json?.error ?? null });
  return answer.json?.data;
};
const dashboard = async (tag) => {
  await read(`${tag} season-yield`, `/dashboard/season-yield?farmId=${farmId}`);
  await read(`${tag} recent-operations`, `/dashboard/recent-operations?farmId=${farmId}&limit=5`);
};
await dashboard('before');
const parcels = await read('parcels', `/parcels?farmId=${farmId}&limit=5`);
const seasons = await read('seasons', `/seasons?farmId=${farmId}`);
const varieties = await read('varieties', `/varieties?farmId=${farmId}&limit=5`);
const products = await read('products', `/products?farmId=${farmId}&limit=5`);
const plantings = await read('plantings', `/plantings?farmId=${farmId}&limit=5`);
const taskTypes = await read('task-types', `/task-types?farmId=${farmId}&limit=100`);
const entries = await read('work-entries', `/work-entries?farmId=${farmId}&limit=5`);
if (create) {
  // R-07a: the product's first parcel opens its season from 1 January; R-17: a harvest is not dated before the parcel's
  // first planting; R-09: a harvest's kilograms per variety, each planted on the row's rows; R-26: «Tapşıran» with a wage.
  const today = new Date().toISOString().slice(0, 10);
  const apple = products.find((row) => row.systemKey === 'APPLE');
  const allVarieties = (await call('GET', `/varieties?farmId=${farmId}&limit=100`, token)).json?.data ?? [];
  const appleSorts = allVarieties.filter((row) => row.productId === apple.id && row.active).slice(0, 2);
  const categories = (await call('GET', `/worker-categories?farmId=${farmId}&limit=100`, token)).json?.data ?? [];
  show('worker-categories', categories.map((row) => ({ id: row.id, name: row.name, payType: row.payType, payMode: row.payMode, active: row.active })));
  let daily = categories.find((row) => row.payType === 'DAILY' && row.active !== false);
  if (!daily) {
    // The empty database has no day-paid category: one «DS5 Fəhlə» at 20 ₼ a day.
    const made = await call('POST', '/worker-categories', token, {
      clientUuid: '0d5a5000-0000-4000-8000-000000000002',
      farmId,
      name: 'DS5 Fəhlə',
      payType: 'DAILY',
      rate: 2_000,
    });
    show('POST /worker-categories', { status: made.status, error: made.json?.error ?? null });
    daily = made.json?.data;
  }
  const employees = (await call('GET', `/employees?farmId=${farmId}&limit=100`, token)).json?.data ?? [];
  const tapsiran = employees.find((row) => row.active);
  show('inputs', {
    today,
    apple: apple?.id ?? null,
    sorts: appleSorts.map((row) => row.name),
    category: daily?.name ?? null,
    employee: tapsiran?.name ?? tapsiran?.id ?? null,
  });
  const parcel = await call('POST', '/parcels', token, {
    clientUuid: '0d5a5000-0000-4000-8000-000000000001',
    farmId,
    productId: apple.id,
    rowSpacingCm: 400,
    treeSpacingCm: 150,
    rowGroups: [{ rowCount: 10, lengthCm: 15_000 }],
    sectionGapCm: 0,
    startPoint: 'Kənd tərəfi',
  });
  const parcelId = parcel.json?.data?.id;
  show('POST /parcels', { status: parcel.status, parcelId: parcelId ?? null, error: parcel.json?.error ?? null });
  for (const [index, sort] of appleSorts.entries()) {
    const planting = await call('POST', '/plantings', token, {
      clientUuid: `0d5a5000-0000-4000-8000-00000000001${String(index)}`,
      farmId,
      parcelId,
      varietyId: sort.id,
      rowRanges: [{ fromRow: index * 5 + 1, toRow: index * 5 + 5 }],
      plantDate: '2020-03-15',
      treeAge: 1,
      mode: 'RETROSPECTIVE',
    });
    show(`POST /plantings ${sort.name}`, { status: planting.status, error: planting.json?.error ?? null });
  }
  const task = (key) => taskTypes.find((row) => row.systemKey === key);
  const plan = async (tag, uuid, systemKey) => {
    const answer = await call('POST', '/work-entries', token, {
      clientUuid: uuid,
      farmId,
      businessDate: today,
      payMode: 'DAILY',
      workers: [{ categoryId: daily.id, headcount: 2 }],
      entries: [{ parcelId, taskTypeId: task(systemKey).id }],
    });
    const rows = answer.json?.data?.entries ?? answer.json?.data?.rows ?? [];
    show(`POST /work-entries ${tag}`, {
      status: answer.status,
      keys: Object.keys(answer.json?.data ?? {}),
      rows: rows.map((row) => `${row.id} ${row.docNo} ${row.status}`),
      error: answer.json?.error ?? null,
    });
    return rows[0]?.id;
  };
  const harvestId = await plan('harvest', '0d5a5000-0000-4000-8000-000000000021', 'HARVEST');
  if (harvestId) {
    const done = await call('POST', `/work-entries/${harvestId}/complete`, token, {
      farmId,
      harvest: appleSorts.map((sort, index) => ({ varietyId: sort.id, quantityGram: index === 0 ? 1_250_000 : 55_500 })),
      isCapex: false,
      wageStatus: 'PAYABLE',
      assignedById: tapsiran?.id,
    });
    show('complete harvest', { status: done.status, error: done.json?.error ?? null });
  }
  await plan('pruning (pending)', '0d5a5000-0000-4000-8000-000000000022', 'PRUNING');
  // A first run planned IRRIGATION: 422 rule 3.6.5-irrigation (water is logged in «Suvarma & Göllər»).
  const other = taskTypes.find(
    (row) => row.workGroup === 'GENERAL' && !row.needsMaterial && !['HARVEST', 'PRUNING'].includes(row.systemKey),
  );
  const cancelId = await plan(`${other.name} (to cancel)`, '0d5a5000-0000-4000-8000-000000000024', other.systemKey);
  if (cancelId) {
    const cancel = await call('POST', `/work-entries/${cancelId}/cancel`, token, { farmId, reason: 'DS5 live run' });
    show(`cancel ${other.name}`, { status: cancel.status, error: cancel.json?.error ?? null });
  }
  await dashboard('after');
}
show('counts', {
  parcels: parcels?.length ?? null,
  seasons: seasons?.length ?? null,
  varieties: varieties?.length ?? null,
  products: products?.length ?? null,
  plantings: plantings?.length ?? null,
  taskTypes: taskTypes?.length ?? null,
  entries: entries?.length ?? null,
  create,
});
