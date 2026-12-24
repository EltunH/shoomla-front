// What the API does with bad input: unknown keys, wrong types and sizes in every body, then stored texts (HTML, spreadsheet
// formulas) and import files. The sweep sends a key no DTO knows with every body, so nothing of it is stored.
// Usage: node scripts/security/input.mjs [track, default c]
import { randomUUID } from 'node:crypto';
import { bodyOf, call, check, finish, operations, ORIGIN, schemaOf, signIn } from './lib.mjs';

const track = process.argv[2] ?? 'c';
const token = await signIn(`sahib.${track}@shoomla.az`);
const { farms } = (await call('GET', '/auth/me', { token })).data;
const farmId =
  farms.find((farm) => farm.status === 'ACTIVE' && farm.name === 'Demo Bağı')?.id ??
  farms.find((farm) => farm.status === 'ACTIVE').id;
const today = new Date().toISOString().slice(0, 10);

// ---- 1. every body: an unknown key, and each known key with values of the wrong type or size
const BAD = {
  integer: { fraction: 1.5, huge: 1e17, text: 'abc', bool: true, list: [1], negative: -1 },
  date: { noDay: '2026-02-30', text: 'x', number: 5, object: {} },
  uuid: { text: 'x', number: 1, object: {}, sql: "' OR 1=1 --" },
  string: { number: 5, object: { a: 1 }, long: 'a'.repeat(20_000) },
  boolean: { text: 'yes', number: 1 },
};
const typeOf = (schema) =>
  schema.format === 'uuid'
    ? 'uuid'
    : schema.format?.startsWith('date')
      ? 'date'
      : schema.type === 'number'
        ? 'integer'
        : schema.type;
const SERVER_KEYS =
  /^(orgId|organizationId|createdBy|updatedBy|createdAt|deletedAt|docNo|balance|total|totalAmount|passwordHash|role|status)$/;
const taken = {};
const serverKeys = [];
const tally = { bodies: 0, unknownRefused: 0, badValues: 0, refused: 0, serverErrors: 0 };
for (const { method, path, op } of operations) {
  const body = bodyOf(op);
  if (!body || path.startsWith('/platform') || path === '/auth/logout' || path === '/auth/refresh')
    continue;
  const url = path
    .replace(/\{day\}/, today)
    .replace(/\{role\}/, 'VIEWER')
    .replace(/\{module\}/, 'orchards')
    .replace(/\{key\}/, 'DELETE')
    .replace(/\{farmId\}/, farmId)
    .replace(/\{\w+\}/g, () => randomUUID());
  const query = (op.parameters ?? []).some((p) => p.in === 'query' && p.name === 'farmId')
    ? `?farmId=${farmId}`
    : '';
  const send = (extra) =>
    call(method, url + query, {
      token,
      body: {
        farmId,
        ...('fromFarmId' in (schemaOf(body).properties ?? {}) ? { fromFarmId: farmId } : {}),
        bs6: true,
        ...extra,
      },
      headers: path.startsWith('/auth') ? { Origin: ORIGIN } : {},
    });
  tally.bodies += 1;
  const named = (answer) =>
    Array.isArray(answer.error?.details) ? answer.error.details.map((d) => d.field) : [];
  const plain = await send({});
  if (named(plain).includes('bs6')) tally.unknownRefused += 1;
  else
    check(
      `${method} ${path} refuses an unknown key`,
      false,
      `${plain.status} ${JSON.stringify(plain.error).slice(0, 200)}`,
    );
  for (const [key, node] of Object.entries(schemaOf(body).properties ?? {})) {
    if (SERVER_KEYS.test(key)) serverKeys.push(`${method} ${path} ${key}`);
    const schema = schemaOf(node.allOf?.[0] ?? node) ?? {};
    const kind = schema.enum ? 'string' : typeOf(schema);
    for (const [name, value] of Object.entries(BAD[kind] ?? {})) {
      const answer = await send({ [key]: value });
      tally.badValues += 1;
      if (answer.status >= 500) {
        tally.serverErrors += 1;
        check(`${method} ${path} ${key} ${name}`, false, answer.status);
      }
      if (named(answer).includes(key) || (key === 'farmId' && answer.status === 403))
        tally.refused += 1;
      else (taken[`${kind} ${name}`] ??= []).push(`${method} ${path} ${key}`);
    }
  }
}
check(
  `every body refuses a key it does not know (${tally.unknownRefused} of ${tally.bodies})`,
  tally.unknownRefused === tally.bodies,
);
check('no bad value is a server error', tally.serverErrors === 0, tally);
console.log(`INFO keys that sound like the server's: ${serverKeys.join('; ') || 'none'}`);
for (const [kind, list] of Object.entries(taken))
  console.log(
    `INFO not refused by the DTO, ${kind}: ${list.length}: ${list.slice(0, 40).join('; ')}`,
  );

// ---- 2. the envelope: broken JSON, a wrong content type, a body over the limit, prototype keys
const raw = (body, type = 'application/json') =>
  call('POST', '/parties', { token, body, headers: { 'Content-Type': type } });
const broken = await raw('{"a":');
check(
  'broken JSON: a refusal without inner detail',
  broken.status >= 400 && broken.status < 500 && !/node_modules|\.js:|at /.test(broken.text),
  `${broken.status} ${broken.text.slice(0, 160)}`,
);
const xml = await raw('<a/>', 'text/xml');
check('another content type is refused', xml.status >= 400 && xml.status < 500, xml.status);
const big = await raw(JSON.stringify({ farmId, name: 'x'.repeat(150_000) }));
check('a body over the limit is refused', big.status >= 400 && big.status < 500, big.status);
const proto = await raw(
  `{"farmId":"${farmId}","__proto__":{"isAdmin":true},"constructor":{"prototype":{"x":1}}}`,
);
check('prototype keys are refused', proto.status === 422, proto.status);

// ---- 3. stored texts: kept as typed, given back as data; the files guard a formula
const run = Date.now().toString(36);
const HTML = `<img src=x onerror=alert(1)>${run}`;
const names = {
  html: HTML,
  formula: `=HYPERLINK("http://evil.localhost","${run}")`,
  plus: `+1+1 ${run}`,
  minus: `-1+1 ${run}`,
  at: `@SUM(1) ${run}`,
  tab: `\t=1+1 ${run}`,
  space: ` =1+1 ${run}`,
};
const parties = [];
try {
  for (const [kind, name] of Object.entries(names)) {
    const made = await call('POST', '/parties', {
      token,
      body: {
        clientUuid: randomUUID(),
        farmId,
        type: 'SUPPLIER',
        name,
        note: `=1+1 ${kind}`,
        phone: '+994 50 000 00 00',
      },
    });
    if (made.status >= 300)
      console.log(`note: party ${kind}: ${made.status} ${JSON.stringify(made.error)}`);
    else parties.push({ kind, id: made.data.id, name: made.data.name });
  }
  check(
    'HTML in a name comes back as typed, in JSON',
    parties.some((p) => p.kind === 'html' && p.name === HTML),
  );
  const file = await call('GET', `/parties/export?type=SUPPLIER&farmId=${farmId}`, { token });
  const content = file.data?.content ?? file.text;
  const cells = content.split(/;|\r\n/).filter((cell) => cell.includes(run) || /=1\+1/.test(cell));
  const open = cells.filter((cell) => /^"?\s*[=+\-@]/.test(cell));
  check(
    'party file: no cell of ours starts as a formula',
    cells.length > 0 && open.length === 0,
    open.length ? open.slice(0, 6) : `${cells.length} cells`,
  );
  const search = await call('GET', `/search?q=${encodeURIComponent(run)}&farmId=${farmId}`, {
    token,
  });
  check('search: names are data', search.status === 200, search.headers.get('content-type'));
} finally {
  for (const { id } of parties) {
    const gone = await call('DELETE', `/parties/${id}?farmId=${farmId}`, {
      token,
      body: undefined,
    });
    if (gone.status >= 300)
      console.log(`note: party ${id} stays: ${gone.status} ${JSON.stringify(gone.error)}`);
  }
}

// ---- 4. import files, always as a dry run
const imports = operations
  .filter(({ path }) => path.startsWith('/imports/') && path !== '/imports/work-entries')
  .map(({ path }) => path);
for (const path of imports) {
  const extra = path === '/imports/parties' ? { partyType: 'SUPPLIER' } : {};
  const send = (csv) =>
    call('POST', path, { token, body: { farmId, csv, dryRun: true, ...extra } });
  const answers = {
    binary: await send('PK\u0003\u0004\u0000\u0001'),
    empty: await send(''),
    many: await send(`a;b\r\n${'x;y\r\n'.repeat(16_000)}`),
    big: await send('x'.repeat(102_401)),
  };
  check(
    `${path}: a wrong, empty, long or big file is refused`,
    Object.values(answers).every((a) => a.status >= 400 && a.status < 500),
    Object.entries(answers)
      .map(([k, a]) => `${k} ${a.status}`)
      .join(', '),
  );
}

// ---- 5. the headers of an answer
const any = await call('GET', '/farms', { token });
console.log(`INFO API headers: ${[...any.headers.keys()].join(', ')}`);
check(
  'an unknown route tells nothing of the framework',
  !/node_modules|Nest/i.test((await call('GET', '/nope', { token })).text),
);
finish();
