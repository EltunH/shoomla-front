// Session, sign-in, invitation, reset and the platform's tokens, sent straight to the API. Every account it signs out, locks or
// switches off is one it made itself. It never signs the platform administrator out: that ends every session of theirs.
// Usage: node scripts/security/session.mjs [track, default c]
import { createHmac, randomUUID } from 'node:crypto';
import { call, check, finish, makeUser, ORIGIN, PASSWORD, platformToken, signIn } from './lib.mjs';

const track = process.argv[2] ?? 'c';
const owner = await signIn(`sahib.${track}@shoomla.az`);
const platform = await platformToken();
const { orgId, farms } = (await call('GET', '/auth/me', { token: owner })).data;
const farmId = farms.find((farm) => farm.status === 'ACTIVE').id;
const run = Date.now().toString(36);
const NEW_PASSWORD = `bs6-${randomUUID()}`;
const user = (part, role = 'MANAGER') =>
  makeUser(owner, platform, orgId, {
    name: `BS6 ${part}`,
    email: `bs6.${part}.${run}@shoomla.az`,
    role,
  });
const login = (email, password = PASSWORD, headers = { Origin: ORIGIN }) =>
  call('POST', '/auth/login', { body: { email, password }, headers });
const cookieOf = (answer) => answer.headers.getSetCookie()[0] ?? '';
const pair = (setCookie) => setCookie.split(';')[0];
const refresh = (cookie, headers = { Origin: ORIGIN }) =>
  call('POST', '/auth/refresh', {
    body: {},
    headers: { ...headers, ...(cookie ? { Cookie: cookie } : {}) },
  });
const logout = (cookie, headers = { Origin: ORIGIN }) =>
  call('POST', '/auth/logout', { body: {}, headers: { ...headers, Cookie: cookie } });
const meStatus = async (token) => (await call('GET', '/auth/me', { token })).status;
const median = (list) => list.sort((a, b) => a - b)[Math.floor(list.length / 2)];
const same = (a, b) =>
  JSON.stringify([a.status, { ...a.error, requestId: 0 }]) ===
  JSON.stringify([b.status, { ...b.error, requestId: 0 }]);
const made = [];

try {
  // ---- 1. the cookie
  const one = await user('session');
  made.push(one);
  const first = await login(one.email);
  const cookie = cookieOf(first);
  check(
    'cookie: HttpOnly, SameSite=Strict, Path=/v1/auth, no Domain',
    /HttpOnly/.test(cookie) &&
      /SameSite=Strict/.test(cookie) &&
      /Path=\/v1\/auth(;|$)/.test(cookie) &&
      !/Domain/i.test(cookie),
    cookie.replace(/=[^;]+/, '=(value)'),
  );
  check(
    'login body: only the access token and its lifetime',
    Object.keys(first.data).sort().join() === 'accessToken,expiresIn',
    Object.keys(first.data).join(),
  );
  const claims = JSON.parse(Buffer.from(first.data.accessToken.split('.')[1], 'base64url'));
  check(
    'access token: at most one hour, no personal data',
    claims.exp - claims.iat <= 3600 && !JSON.stringify(claims).includes('@'),
    { seconds: claims.exp - claims.iat, keys: Object.keys(claims) },
  );
  check(
    'the throttle announces itself',
    first.headers.has('x-ratelimit-limit'),
    `limit ${first.headers.get('x-ratelimit-limit')} (this instance runs with a raised one)`,
  );

  // ---- 2. CSRF on the cookie routes
  for (const [name, headers] of [
    ['foreign', { Origin: 'http://evil.localhost' }],
    ['none', {}],
    ['null', { Origin: 'null' }],
    ['look-alike', { Origin: `${ORIGIN}.evil.localhost` }],
  ]) {
    const answers = [
      await login(one.email, PASSWORD, headers),
      await refresh(pair(cookie), headers),
      await logout(pair(cookie), headers),
    ];
    check(
      `origin ${name}: login, refresh and logout are refused, no cookie`,
      answers.every((a) => a.status === 403 && a.headers.getSetCookie().length === 0),
      answers.map((a) => a.status).join(),
    );
  }
  check(
    'the cookie alone opens no other route',
    (await call('GET', '/auth/me', { headers: { Cookie: pair(cookie) } })).status === 401,
  );

  // ---- 3. rotation, a second tab, reuse of an old token
  const second = await refresh(pair(cookie));
  const rotated = cookieOf(second);
  check('refresh rotates the cookie', second.status === 200 && pair(rotated) !== pair(cookie));
  const tab = await refresh(pair(cookie));
  check(
    'second tab with the old cookie: an access token, no cookie',
    tab.status === 200 && tab.headers.getSetCookie().length === 0,
    tab.status,
  );
  const other = await login(one.email);
  const third = await refresh(pair(rotated));
  const replay = await refresh(pair(cookie));
  check('a token two rotations old is reuse: 401', replay.status === 401, replay.status);
  const after = [await refresh(pair(cookieOf(third))), await refresh(pair(cookieOf(other)))];
  check(
    'reuse ends every session of the user',
    after.every((a) => a.status === 401),
    after.map((a) => a.status).join(),
  );

  // ---- 4. logout
  const [a, b] = [await login(one.email), await login(one.email)];
  check(
    'logout answers 200 and removes the cookie',
    /Max-Age=0/.test(cookieOf(await logout(pair(cookieOf(a))))),
  );
  check('after logout its refresh is refused', (await refresh(pair(cookieOf(a)))).status === 401);
  check('the other browser stays signed in', (await refresh(pair(cookieOf(b)))).status === 200);
  console.log(`INFO access token of the signed-out session: ${await meStatus(a.data.accessToken)}`);

  // ---- 5. the links and a switched-off user. A reset link only travels by mail, which this machine does not send: that a
  // reset ends every session is read in password-reset.service.ts (`consume`) and its test, not seen here.
  const setPassword = (token, password) =>
    call('POST', '/auth/reset-password', { body: { token, password } });
  const invited = await call('POST', '/users', {
    token: owner,
    body: {
      clientUuid: randomUUID(),
      name: 'BS6 link',
      email: `bs6.link.${run}@shoomla.az`,
      role: 'VIEWER',
      scope: { allFarms: true, farmIds: [] },
    },
  });
  made.push({ off: () => call('POST', `/users/${invited.data.id}/deactivate`, { token: owner }) });
  const newLink = async () =>
    new URL(
      (
        await call(
          'POST',
          `/platform/organizations/${orgId}/users/${invited.data.id}/invite-link`,
          { token: platform },
        )
      ).data.url,
    ).searchParams.get('token');
  const oldLink = await newLink();
  const goodLink = await newLink();
  check(
    'invitation: a newer link retires the older one',
    (await setPassword(oldLink, PASSWORD)).status === 401,
  );
  check(
    'invitation: a short password is refused and the link stays',
    (await setPassword(goodLink, 'abc')).status === 422 &&
      (await setPassword(goodLink, PASSWORD)).status < 300,
  );
  check(
    'invitation: a link works once',
    (await setPassword(goodLink, NEW_PASSWORD)).status === 401 &&
      (await login(`bs6.link.${run}@shoomla.az`)).status === 200,
  );
  const linkClaims = JSON.parse(Buffer.from(goodLink.split('.')[1], 'base64url'));
  check(
    'invitation: the link expires',
    linkClaims.exp > linkClaims.iat,
    `${(linkClaims.exp - linkClaims.iat) / 3600} hours`,
  );
  const used = await setPassword(one.inviteToken, PASSWORD);
  const forged = await setPassword(`${one.inviteToken.slice(0, -4)}AAAA`, PASSWORD);
  const garbage = await setPassword('x', PASSWORD);
  const access = await setPassword(first.data.accessToken, PASSWORD);
  check(
    'used, forged, malformed link and an access token in its place: one answer',
    used.status === 401 && same(used, forged) && same(used, garbage) && same(used, access),
    [used, forged, garbage, access].map((x) => x.status).join(),
  );
  const d = await login(one.email);
  await one.off();
  check(
    'switched off: the access token and the refresh are refused at once',
    (await meStatus(d.data.accessToken)) === 401 &&
      (await refresh(pair(cookieOf(d)))).status === 401,
  );

  // ---- 6. enumeration and lockout
  const two = await user('lock');
  made.push(two);
  const wrong = await login(two.email, 'wrong-pass-1');
  const unknown = await login(`nobody.${run}@shoomla.az`, 'wrong-pass-1');
  const offUser = await login(one.email, 'wrong-pass-1');
  check(
    'login: a wrong password, an unknown and a switched-off address answer alike',
    wrong.status === 401 && same(wrong, unknown) && same(wrong, offUser),
    wrong.status,
  );
  const time = async (send) => {
    const started = performance.now();
    await send();
    return performance.now() - started;
  };
  const known = [];
  const strange = [];
  // The known side is an account of ours that is locked after five tries: the refusal pays the same bcrypt either way.
  for (let i = 0; i < 15; i += 1) {
    known.push(await time(() => login(two.email, 'wrong-pass-1')));
    strange.push(await time(() => login(`nobody${i}.${run}@shoomla.az`, 'wrong-pass-1')));
  }
  console.log(
    `INFO login time, median: known and locked ${median(known).toFixed(1)} ms, unknown ${median(strange).toFixed(1)} ms (finding B-3)`,
  );
  const locked = await login(two.email);
  check(
    'after five wrong passwords the right one is refused, with the same answer',
    locked.status === 401 && same(locked, wrong),
    locked.status,
  );
  const forgot = (email) => call('POST', '/auth/forgot-password', { body: { email } });
  const f1 = await forgot(two.email);
  const f2 = await forgot(`nobody.${run}@shoomla.az`);
  check(
    'forgot password: known and unknown address answer alike',
    f1.status === f2.status && JSON.stringify(f1.data) === JSON.stringify(f2.data),
    `${f1.status} ${JSON.stringify(f1.data)}`,
  );

  // ---- 7. forged tokens
  const live = await login((made.push(await user('token', 'VIEWER')), made.at(-1)).email);
  const [head, body, sign] = live.data.accessToken.split('.');
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const payload = JSON.parse(Buffer.from(body, 'base64url'));
  const asOwner = encode({ ...payload, role: 'OWNER' });
  const weak = createHmac('sha256', 'secret').update(`${head}.${asOwner}`).digest('base64url');
  const forgedTokens = {
    'alg none': `${encode({ alg: 'none', typ: 'JWT' })}.${asOwner}.`,
    'changed claims': `${head}.${asOwner}.${sign}`,
    'weak secret': `${head}.${asOwner}.${weak}`,
    'refresh token as access': pair(cookieOf(live)).split('=')[1],
  };
  for (const [name, token] of Object.entries(forgedTokens))
    check(`token ${name}: 401`, (await meStatus(token)) === 401);

  // ---- 8. the platform's tokens
  const viewer = live.data.accessToken;
  check(
    'a member token opens no platform route',
    (
      await Promise.all(
        [
          '/platform/me',
          '/platform/organizations',
          '/platform/audit',
          `/platform/exports?kind=customers`,
        ].map((path) => call('GET', path, { token: owner })),
      )
    ).every((x) => x.status === 401),
  );
  check(
    'the platform token opens no customer route',
    (
      await Promise.all(
        ['/auth/me', '/farms', `/parcels?farmId=${farmId}`].map((path) =>
          call('GET', path, { token: platform }),
        ),
      )
    ).every((x) => x.status === 401),
  );
  const state = await call('GET', '/platform/session', { token: platform });
  const busy =
    JSON.stringify(state.data).includes('"sessionId":"') ||
    JSON.stringify(state.data).includes('"orgId":"');
  if (busy)
    console.log(
      'note: the administrator is inside an organisation (another run): the entry session is not checked',
    );
  else {
    const entered = await call('POST', `/platform/organizations/${orgId}/session`, {
      token: platform,
      body: { mode: 'A', reason: 'BS6 security check of the entry token' },
    });
    if (entered.status >= 300)
      throw new Error(`entry ${entered.status} ${JSON.stringify(entered.error)}`);
    const entry = entered.data.accessToken;
    const sessionId = entered.data.sessionId ?? entered.data.session?.sessionId ?? entered.data.id;
    const foreign = (
      await call('GET', '/farms?limit=1', {
        token: await signIn(`sahib.${track === 'b' ? 'c' : 'b'}@shoomla.az`),
      })
    ).data[0].id;
    check(
      'entry token: its organisation only',
      (await meStatus(entry)) === 200 &&
        (await call('GET', `/farms/${foreign}`, { token: entry })).status === 404,
    );
    check(
      'entry token: no platform route',
      (await call('GET', '/platform/organizations', { token: entry })).status === 401,
    );
    const user2 = await call('POST', '/users', { token: entry, body: {} });
    console.log(`INFO entry token on POST /users: ${user2.status} ${user2.error?.code}`);
    const twice = await call('POST', `/platform/organizations/${orgId}/session`, {
      token: platform,
      body: { mode: 'A', reason: 'BS6 security check, second one' },
    });
    check('one live entry session per administrator', twice.status === 409, twice.status);
    const ended = await call('POST', '/auth/platform-session/end', { token: entry });
    check(
      'an ended entry session refuses its token at once',
      ended.status < 300 && (await meStatus(entry)) === 401,
      `${ended.status} ${sessionId ? '' : 'no id'}`,
    );
    const trail = await call('GET', `/audit?limit=20`, { token: owner });
    check(
      'the customer sees the entry in the journal',
      JSON.stringify(trail.data).includes('BS6 security check') ||
        JSON.stringify(trail.data).toLowerCase().includes('platform'),
      '',
    );
  }
  check(
    'a viewer cannot end or extend a platform session',
    (await call('POST', '/auth/platform-session/end', { token: viewer })).status >= 400,
  );
} finally {
  for (const each of made) await each.off();
}
finish();
