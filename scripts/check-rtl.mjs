// RTL readiness (owner 2026-11-04: the app will also be sold to Arabic-speaking markets). Layout uses logical
// Tailwind utilities (ms/me, ps/pe, start/end, border-s/e, rounded-s/e, text-start/end) so <html dir="rtl"> mirrors it
// with no further change. A physical utility is allowed only behind an `ltr:` / `rtl:` variant, where it is the RTL
// fix itself (origin-left rtl:origin-right). CSS files must not use physical margin/padding/border/inset either.
// Exit code 1 lists the offending tokens.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const SRC = join(ROOT, 'src');

/** Physical utility → its logical replacement (the hint in the error). */
const LOGICAL = {
  ml: 'ms',
  mr: 'me',
  pl: 'ps',
  pr: 'pe',
  left: 'start',
  right: 'end',
  'scroll-ml': 'scroll-ms',
  'scroll-mr': 'scroll-me',
  'scroll-pl': 'scroll-ps',
  'scroll-pr': 'scroll-pe',
  'border-l': 'border-s',
  'border-r': 'border-e',
  'rounded-l': 'rounded-s',
  'rounded-r': 'rounded-e',
  'rounded-tl': 'rounded-ss',
  'rounded-tr': 'rounded-se',
  'rounded-bl': 'rounded-es',
  'rounded-br': 'rounded-ee',
  'text-left': 'text-start',
  'text-right': 'text-end',
};
const byLength = (a, b) => b.length - a.length;
const PREFIXES = Object.keys(LOGICAL).sort(byLength).join('|');
// ml, left ... are never a class on their own, so they need a value; border-l, text-left ... may stand bare.
const BARE = Object.keys(LOGICAL)
  .filter((key) => key.includes('-'))
  .sort(byLength)
  .join('|');
// A token starts after whitespace, a quote, a backtick or a variant colon; the variants before it are captured.
const CLASS = new RegExp(
  `(?<=^|[\\s"'\`])((?:[\\w\\-\\[\\]=&@*/.]+:)*)-?(?:(${PREFIXES})(?=-[\\w\\[(])|(${BARE})(?=[\\s"'\`]|$))`,
  'g',
);
const CSS =
  /\b(margin|padding|border|scroll-margin|scroll-padding)-(left|right)\b|^\s*(left|right)\s*:|text-align:\s*(left|right)/;

function filesOf(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return filesOf(path);
    return /\.(tsx?|css)$/.test(name) ? [path] : [];
  });
}

const found = [];
for (const file of filesOf(SRC)) {
  const name = relative(ROOT, file).replaceAll('\\', '/');
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, index) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
      const where = `${name}:${index + 1}`;
      if (file.endsWith('.css')) {
        if (CSS.test(line))
          found.push(`${where}  ${line.trim()} (use the *-inline-start / *-inline-end property)`);
        return;
      }
      for (const [, variants, prefix, bare] of line.matchAll(CLASS)) {
        if (/(^|:)(ltr|rtl):/.test(variants)) continue;
        const key = prefix ?? bare;
        found.push(`${where}  ${key} (use ${LOGICAL[key]})`);
      }
    });
}

if (found.length) {
  console.error(
    `Physical direction utilities (${found.length}; RTL needs the logical ones):\n  ${found.join('\n  ')}`,
  );
  process.exit(1);
}
console.log('rtl: ok (logical direction utilities only)');
