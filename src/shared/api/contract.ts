import type { components, paths } from './openapi.gen';

// Type helpers over the generated backend contract (api/openapi.json, `npm run api:gen`). Types only: the module
// slices (BW8b ..) type their calls with them. Paths are the openapi keys, with the `/v1` prefix.

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

/** Every component schema (DTOs, enums) of the backend contract. */
export type ApiSchemas = components['schemas'];

type Operation<P extends keyof paths, M extends Method> = NonNullable<paths[P][M]>;

/** Query parameters of an operation (`never` when it declares none). */
export type ApiQuery<P extends keyof paths, M extends Method> =
  Operation<P, M> extends { parameters: { query?: infer Q } } ? Exclude<Q, undefined> : never;

type JsonBody<R> = R extends { content: { 'application/json': infer B } } ? B : never;

/** JSON request body of an operation (`never` when it takes none). */
export type ApiBody<P extends keyof paths, M extends Method> = JsonBody<
  NonNullable<Operation<P, M>['requestBody']>
>;
