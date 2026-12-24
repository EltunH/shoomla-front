/// <reference types="node" />
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';

// Checks what a mock handler answers against the backend's response schema (api/openapi.json): a missing or wrongly
// typed key, and a key the backend does not send. The request side is `src/mocks/contractGuard.ts`.

type Json = Record<string, unknown>;
type Operation = { responses?: Record<string, { content?: Record<string, { schema?: Json }> }> };
type Spec = {
  paths: Record<string, Record<string, Operation>>;
  components: { schemas: Record<string, Json> };
};

export type AnswerIssue = { op: string; path: string; code: string; message: string };

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The openapi schema as a standalone JSON schema: `$defs` references, and objects closed to undeclared keys. */
function toJsonSchema(node: unknown, open = false): unknown {
  if (Array.isArray(node)) return node.map((item) => toJsonSchema(item, open));
  if (!isObject(node)) return node;
  const out: Json = {};
  for (const [key, value] of Object.entries(node)) {
    if (key === 'example' || key === 'description' || key === 'format') continue;
    if (key === '$ref') out.$ref = String(value).replace('#/components/schemas/', '#/$defs/');
    // Parts of an intersection each see the other parts' keys, so they stay open.
    else if (key === 'allOf' && Array.isArray(value))
      out.allOf = toJsonSchema(value, value.length > 1);
    else if (key === 'properties' && isObject(value))
      out.properties = Object.fromEntries(
        Object.entries(value).map(([name, child]) => [name, toJsonSchema(child)]),
      );
    else out[key] = toJsonSchema(value);
  }
  if (isObject(out.properties) && !('additionalProperties' in out) && !open)
    out.additionalProperties = false;
  return out;
}

export function createAnswerChecker(specFile = join(process.cwd(), 'api', 'openapi.json')) {
  const spec = JSON.parse(readFileSync(specFile, 'utf8')) as Spec;
  const defs = toJsonSchema(spec.components.schemas) as Json;
  const templates = Object.keys(spec.paths).map((path) => ({ path, segments: path.split('/') }));
  const compiled = new Map<string, z.ZodType | null>();

  function templateOf(method: string, pathname: string) {
    const segments = pathname.split('/');
    const literals = (parts: string[]) => parts.filter((part) => !part.startsWith('{')).length;
    return templates
      .filter(
        (item) =>
          spec.paths[item.path]?.[method] !== undefined &&
          item.segments.length === segments.length &&
          item.segments.every((part, index) => part.startsWith('{') || part === segments[index]),
      )
      .sort((a, b) => literals(b.segments) - literals(a.segments))[0]?.path;
  }

  /** The `data` schema only: the mock envelope leaves `meta.requestId` out on purpose. */
  function schemaOf(method: string, path: string, status: number) {
    const key = `${method} ${path} ${status}`;
    const known = compiled.get(key);
    if (known !== undefined) return known;
    const envelope =
      spec.paths[path]?.[method]?.responses?.[status]?.content?.['application/json']?.schema;
    const data = isObject(envelope?.properties) ? envelope.properties.data : undefined;
    const schema = data
      ? z.fromJSONSchema({ ...(toJsonSchema(data) as Json), $defs: defs } as Parameters<
          typeof z.fromJSONSchema
        >[0])
      : null;
    compiled.set(key, schema);
    return schema;
  }

  return (method: string, pathname: string, status: number, body: unknown): AnswerIssue[] => {
    const verb = method.toLowerCase();
    const path = templateOf(verb, pathname);
    if (!path)
      return [
        { op: `${method} ${pathname}`, path: '', code: 'route', message: 'not in the contract' },
      ];
    const op = `${method} ${path}`;
    const declared = spec.paths[path]?.[verb]?.responses ?? {};
    if (!(status in declared))
      return [{ op, path: '', code: 'status', message: `${status} is not declared` }];
    const schema = schemaOf(verb, path, status);
    if (!schema || !isObject(body)) return [];
    const result = schema.safeParse(body.data);
    if (result.success) return [];
    return result.error.issues.map((issue) => ({
      op,
      path: issue.path.map((part) => (typeof part === 'number' ? '[]' : String(part))).join('.'),
      code: issue.code,
      message: issue.message.slice(0, 200),
    }));
  };
}

/** `VITE_CONTRACT_ANSWERS=record`: every issue of the running tests goes to `scripts/parity/backend/out/answers`. */
export function recordAnswers(events: {
  on: (
    name: 'response:mocked',
    listener: (event: { request: Request; response: Response }) => void,
  ) => void;
}) {
  const check = createAnswerChecker();
  const dir = join(process.cwd(), 'scripts', 'parity', 'backend', 'out', 'answers');
  mkdirSync(dir, { recursive: true });
  const seen = new Set<string>();
  events.on('response:mocked', ({ request, response }) => {
    if (response.status >= 300 || response.status === 204) return;
    if (!response.headers.get('Content-Type')?.includes('application/json')) return;
    const copy = response.clone();
    void copy.json().then((body: unknown) => {
      for (const issue of check(request.method, new URL(request.url).pathname, copy.status, body)) {
        const line = JSON.stringify(issue);
        if (seen.has(line)) continue;
        seen.add(line);
        appendFileSync(join(dir, `${process.pid}.jsonl`), `${line}\n`);
      }
    });
  });
}
