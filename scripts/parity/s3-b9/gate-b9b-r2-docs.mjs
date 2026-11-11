// S3 B9b gate round 2: the AN-86..AN-89 rows of docs/API_NEEDS.md — table cells (a «|» outside backticks splits a
// cell; a «\|» does not), and the AN-87 / AN-89 text.
// Usage: node scripts/parity/s3-b9/gate-b9b-r2-docs.mjs
import { readFileSync } from 'node:fs';

const rows = readFileSync('docs/API_NEEDS.md', 'utf8').split(/\r?\n/);
// GFM: a pipe splits a cell unless escaped, even inside a code span.
const cells = (line) => line.split(/(?<!\\)\|/).length - 2;
rows.forEach((line, i) => {
  if (/^\| (ID|AN-8[6-9]) /.test(line)) console.log(`${i + 1} ${line.slice(0, 8)} cells ${cells(line)}`);
});
for (const id of ['AN-87', 'AN-89']) console.log(`\n${id}:\n${rows.find((line) => line.startsWith(`| ${id} `))}`);
