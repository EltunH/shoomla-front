// Moves `src/<path>.tsx:N` refs in docs/inventory/*.md to the new line numbers after uncommitted edits, from the
// `git diff -U0 HEAD` hunks. A ref inside a changed hunk is printed for a manual check instead of being guessed.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const changed = execFileSync('git', ['diff', '--name-only', 'HEAD', '--', 'src'], { encoding: 'utf8' })
  .split('\n')
  .filter((path) => path.endsWith('.tsx') || path.endsWith('.ts'));

const maps = new Map();
for (const path of changed) {
  const hunks = [
    ...execFileSync('git', ['diff', '-U0', 'HEAD', '--', path], { encoding: 'utf8' }).matchAll(
      /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm,
    ),
  ].map((m) => ({ oldStart: +m[1], oldLen: m[2] === undefined ? 1 : +m[2], newStart: +m[3], newLen: m[4] === undefined ? 1 : +m[4] }));
  maps.set(path, (line) => {
    let shift = 0;
    for (const h of hunks) {
      const oldEnd = h.oldStart + h.oldLen - 1;
      if (h.oldLen > 0 && line >= h.oldStart && line <= oldEnd) return { line: h.newStart, inHunk: true };
      if (line > (h.oldLen === 0 ? h.oldStart : oldEnd)) shift += h.newLen - h.oldLen;
    }
    return { line: line + shift, inHunk: false };
  });
}

// Gate reports are the gate's own record: never rewritten here.
const dirs = ['docs/inventory'];
for (const dir of dirs) {
  for (const name of readdirSync(dir).filter((file) => file.endsWith('.md'))) {
    const file = `${dir}/${name}`;
    const text = readFileSync(file, 'utf8');
    // `src/x.tsx:12`, `:12-20`, and `, :30` continuations of the same file.
    const next = text.replace(
      /(src\/[\w/.-]+\.tsx?)((?::\d+(?:-\d+)?)(?:,\s*:\d+(?:-\d+)?)*)/g,
      (all, path, lines) => {
        const map = maps.get(path);
        if (!map) return all;
        return (
          path +
          lines.replace(/\d+/g, (num) => {
            const { line, inHunk } = map(+num);
            if (inHunk) console.log(`check ${file}: ${path}:${num} -> ${line} (inside a changed hunk)`);
            return String(line);
          })
        );
      },
    );
    if (next !== text) {
      writeFileSync(file, next);
      console.log(`updated ${file}`);
    }
  }
}
