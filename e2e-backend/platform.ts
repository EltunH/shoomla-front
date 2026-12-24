/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { API, ORIGIN, TAG, TRACK, type Api } from './helpers';

// The platform administrator's side of a chain. Never call its sign-out: that ends every session of the administrator, also
// the other runs' (docs/backend/sync-2026-12/bs6-security.md).

const BACKEND_DIR = process.env.SHOOMLA_BACKEND_DIR ?? 'C:/Users/user/Desktop/Shoomla Backend';
const backendEnv = (key: string): string => {
  const line =
    process.env[key] ??
    readFileSync(`${BACKEND_DIR}/.env`, 'utf8')
      .split(/\r?\n/)
      .find((text) => text.startsWith(`${key}=`))
      ?.slice(key.length + 1);
  if (!line) throw new Error(`${key} is not set`);
  return line;
};
export const admin = () => ({
  email: backendEnv('SUPER_ADMIN_EMAIL'),
  password: backendEnv('SUPER_ADMIN_PASSWORD'),
});

/** A request past the browser. A refusal throws unless `refused` is asked for: then the answer comes back as it is. */
export async function request<T>(
  method: string,
  path: string,
  { token, body, refused }: { token?: string; body?: object; refused?: true } = {},
): Promise<T> {
  const res = await fetch(API + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Origin: ORIGIN,
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    ...(body && { body: JSON.stringify(body) }),
  });
  const answer = (await res.json().catch(() => ({}))) as { data?: unknown; error?: unknown };
  if (refused) return { status: res.status, error: answer.error } as T;
  if (!res.ok) throw new Error(`${method} ${path} ${res.status} ${JSON.stringify(answer.error)}`);
  return answer.data as T;
}

export type Platform = <T = unknown>(method: string, path: string, body?: object) => Promise<T>;
export async function signInPlatform(): Promise<Platform> {
  const { accessToken } = await request<{ accessToken: string }>('POST', '/platform/auth/login', {
    body: admin(),
  });
  return (method, path, body) =>
    request(method, `/platform${path}`, { token: accessToken, ...(body && { body }) });
}

interface Account {
  id: string;
  name: string;
  email: string;
  status: string;
  updatedAt: string;
}
/**
 * A user of the owner's organisation who can sign in (`signIn(browser, key, ...)`); `off` switches the account off. One an
 * earlier run switched off is taken up again: each new account is a mail, and an organisation has 100 a day (429
 * `3.2.5-mail-limit`).
 */
export async function newUser(
  owner: Api,
  platform: Platform,
  prefix: string,
  role: string,
  customRoleId: string | null = null,
) {
  const old = (await owner.list<Account>('/users')).find(
    ({ email, status }) => email.startsWith(prefix) && status === 'INACTIVE',
  );
  let user = old;
  if (old) {
    const { id, updatedAt } = old;
    await owner.send('PATCH', `/users/${id}`, { updatedAt, role, customRoleId });
    await owner.send('POST', `/users/${id}/activate`, {});
  } else {
    const { orgId } = await owner.get<{ orgId: string }>('/auth/me');
    const key = prefix + TAG;
    user = await owner.create<Account>('/users', {
      ...{ name: `BS5 ${key}`, email: `${key}.${TRACK}@shoomla.az`, role },
      ...(customRoleId && { customRoleId }),
      scope: { allFarms: true, farmIds: [] },
    });
    const { url } = await platform<{ url: string }>(
      'POST',
      `/organizations/${orgId}/users/${user.id}/invite-link`,
    );
    await setPassword(url);
  }
  if (!user) throw new Error(`no account ${prefix}`);
  const { id, name, email } = user;
  return {
    ...{ id, name, key: email.replace(`.${TRACK}@shoomla.az`, '') },
    off: () => owner.send('POST', `/users/${id}/deactivate`, {}),
  };
}
export const setPassword = (link: string) =>
  request('POST', '/auth/reset-password', {
    body: { token: new URL(link).searchParams.get('token'), password: 'demo1234' },
  });

export type Level = 'NONE' | 'VIEW' | 'FULL';
/** A role of the owner's own with a level per module on one orchard and no toggle: it sees no money. */
export async function newRole(
  owner: Api,
  farmId: string,
  name: string,
  levels: Record<string, Level>,
) {
  const { customRole, role } = await owner.create<{ customRole: { id: string }; role: string }>(
    '/custom-roles',
    { name },
  );
  for (const [module, level] of Object.entries(levels)) {
    const row = (
      await owner.get<{ role: string; updatedAt: string }[]>(`/roles?farmId=${farmId}`)
    ).find((item) => item.role === customRole.id);
    if (!row) throw new Error(`no role «${name}»`);
    await owner.send('PUT', `/roles/${customRole.id}/modules/${module}`, {
      ...{ farmId, level, updatedAt: row.updatedAt },
    });
  }
  return { id: customRole.id, role };
}

/** Removes a record; used in `finally`, so it says what it could not do and never throws. */
export async function remove(token: string, path: string) {
  const answer = await request<{ status: number; error?: unknown }>('DELETE', path, {
    token,
    refused: true,
  });
  if (answer.status >= 300) console.log(`not removed: ${path} ${JSON.stringify(answer)}`);
}
export const tokenOf = async (key: string) =>
  (
    await request<{ accessToken: string }>('POST', '/auth/login', {
      body: { email: `${key}.${TRACK}@shoomla.az`, password: 'demo1234' },
    })
  ).accessToken;
