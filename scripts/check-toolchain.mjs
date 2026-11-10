// Toolchain gate check (ADR 0007), part of `npm run verify`: the gate must still catch what it is there to catch.
// Writes deliberately broken files, runs the real `typecheck` and `lint` commands on them, and fails if an expected
// error code or rule did not fire. Guards against a version bump, a config edit or a silent engine switch that would
// leave verify green while blind. The probe files are removed afterwards.
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const dirName = '__toolchain_probe__';
const dir = join(root, 'src', 'features', 'registry', 'components', dirName);
const e2eFile = join(root, 'e2e', `${dirName}.ts`);

// file -> { tsc: [error codes], lint: [rule ids as Oxlint prints them] }
const probes = {
  'boundaries.ts': {
    src: `import { LandHeader } from '@/features/land/components/LandHeader';\nexport const x = LandHeader;\n`,
    lint: ['boundaries(dependencies)'],
  },
  'deepRelative.ts': {
    src: `import { cn } from '../../../../shared/lib/cn';\nexport const y = cn;\n`,
    lint: ['eslint(no-restricted-imports)'],
  },
  'typeImport.ts': {
    src: `import { ReactNode } from 'react';\nexport type T = ReactNode;\n`,
    tsc: ['TS1484'],
    lint: ['typescript(consistent-type-imports)'],
  },
  'nonNull.ts': {
    src: `export function f(x?: string): number {\n  return x!.length;\n}\n`,
    lint: ['typescript(no-non-null-assertion)'],
  },
  'floating.ts': {
    src: `async function g(): Promise<void> {}\nexport function h(): void {\n  g();\n}\n`,
    lint: ['typescript(no-floating-promises)'],
  },
  'misused.tsx': {
    src: `export function I() {\n  return <button onClick={async () => { await Promise.resolve(); }}>x</button>;\n}\n`,
    lint: ['typescript(no-misused-promises)'],
  },
  'template.ts': {
    src: `export function t(o: { a: number }): string {\n  return \`\${o}\`;\n}\n`,
    lint: ['typescript(restrict-template-expressions)'],
  },
  'unnecessary.ts': {
    src: `export function u(x: string): string {\n  return x ?? 'none';\n}\n`,
    lint: ['typescript(no-unnecessary-condition)'],
  },
  'hooksRules.tsx': {
    src: `import { useState } from 'react';\nexport function C({ on }: { on: boolean }) {\n  if (on) {\n    const [s] = useState(0);\n    return <i>{s}</i>;\n  }\n  return null;\n}\n`,
    lint: ['react-hooks(rules-of-hooks)'],
  },
  'hooksDeps.tsx': {
    src: `import { useEffect, useState } from 'react';\nexport function D({ id }: { id: number }) {\n  const [v, setV] = useState(0);\n  useEffect(() => {\n    setV(id);\n  }, []);\n  return <i>{v}</i>;\n}\n`,
    lint: ['react-hooks(exhaustive-deps)'],
  },
  'a11yAlt.tsx': {
    src: `export function E() {\n  return <img src="x.png" />;\n}\n`,
    lint: ['jsx-a11y(alt-text)'],
  },
  'danger.tsx': {
    src: `export function G() {\n  return <div dangerouslySetInnerHTML={{ __html: 'x' }} />;\n}\n`,
    lint: ['react(no-danger)'],
  },
  'indexAccess.ts': {
    src: `const xs: number[] = [1];\nexport const a: number = xs[0];\n`,
    tsc: ['TS2322'],
  },
  'unused.ts': {
    src: `export function f(unusedParam: number): number {\n  const unusedLocal = 1;\n  return 2;\n}\n`,
    tsc: ['TS6133'],
  },
  'override.ts': {
    src: `class A {\n  m(): void {}\n}\nexport class B extends A {\n  m(): void {}\n}\n`,
    tsc: ['TS4114'],
  },
  'fallthrough.ts': {
    src: `export function g(x: number): number {\n  let y = 0;\n  switch (x) {\n    case 1:\n      y = 1;\n    case 2:\n      y = 2;\n      break;\n  }\n  return y;\n}\n`,
    tsc: ['TS7029'],
  },
  'badAlias.ts': {
    src: `import { nothing } from '@/features/does-not-exist';\nexport const z = nothing;\n`,
    tsc: ['TS2307'],
  },
  'viteEnv.ts': { src: `export const v: number = import.meta.env.DEV;\n`, tsc: ['TS2322'] },
  'vitestGlobals.ts': { src: `export const d: number = describe;\n`, tsc: ['TS2322'] },
  'jestDom.ts': {
    src: `export function j(el: HTMLElement): void {\n  expect(el).toBeInTheDocument(1);\n}\n`,
    tsc: ['TS2554'],
  },
  'jsxProp.tsx': {
    src: `function C(props: { n: number }) {\n  return <span>{props.n}</span>;\n}\nexport const el = <C n="x" />;\n`,
    tsc: ['TS2322'],
  },
  'zod.ts': {
    src: `import { z } from 'zod';\nconst S = z.object({ a: z.string() });\nexport function h(v: z.infer<typeof S>): number {\n  return v.b;\n}\n`,
    tsc: ['TS2339'],
  },
  'json.ts': {
    src: `import az from '@/shared/i18n/locales/az.json';\nexport const k: number = az;\n`,
    tsc: ['TS2322'],
  },
  'strictNull.ts': {
    src: `export function s(x: string | undefined): number {\n  return x.length;\n}\n`,
    tsc: ['TS18048'],
  },
};
const e2eProbe = { src: `export const e: number = 'node side';\n`, tsc: ['TS2322'] };

function run(args) {
  const r = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8', maxBuffer: 1e8 });
  return `${r.stdout}\n${r.stderr}`;
}
function found(output, re) {
  const map = new Map();
  for (const m of output.matchAll(re)) {
    const file = m[1].split(/[\\/]/).pop();
    if (!map.has(file)) map.set(file, new Set());
    map.get(file).add(m[2]);
  }
  return map;
}

mkdirSync(dir, { recursive: true });
for (const [file, p] of Object.entries(probes)) writeFileSync(join(dir, file), p.src);
writeFileSync(e2eFile, e2eProbe.src);
const failures = [];
try {
  // The exact gate commands (package.json `typecheck` and `lint`), with machine-readable output. The probe folder must
  // not be git-ignored: Oxlint skips git-ignored paths. A killed run's leftovers fail typecheck, so they cannot hide.
  const tsOut = run([join(root, 'scripts', 'typecheck.mjs'), '--pretty', 'false']);
  const lintOut = run([join(root, 'scripts', 'lint.mjs'), '-f', 'unix', dir]);
  const ts = found(tsOut, /([^\s(]*__toolchain_probe__[^\s(]*)\(\d+,\d+\): error (TS\d+)/g);
  const lint = found(
    lintOut,
    /([^\s:]*__toolchain_probe__[^\s:]*):\d+:\d+: .*\[(?:Error|Warning)\/([^\]]+)\]/g,
  );
  const expect = (kind, got, file, codes) => {
    for (const code of codes ?? [])
      if (!got.get(file)?.has(code)) failures.push(`${kind}: ${file} did not report ${code}`);
  };
  for (const [file, p] of Object.entries(probes)) {
    expect('typecheck', ts, file, p.tsc);
    expect('lint', lint, file, p.lint);
  }
  expect('typecheck', ts, `${dirName}.ts`, e2eProbe.tsc);
  if (failures.length) {
    console.error(
      `toolchain check FAILED, the gate no longer catches:\n  ${failures.join('\n  ')}`,
    );
    console.error(
      `--- typecheck output (tail) ---\n${tsOut.slice(-1500)}\n--- lint output (tail) ---\n${lintOut.slice(-1500)}`,
    );
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
  rmSync(e2eFile, { force: true });
}
if (failures.length) process.exit(1);
const n = Object.values(probes).reduce(
  (a, p) => a + (p.tsc?.length ?? 0) + (p.lint?.length ?? 0),
  1,
);
console.log(`toolchain check ok: ${n} expected errors caught by typecheck and lint`);
