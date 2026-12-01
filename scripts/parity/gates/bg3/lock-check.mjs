// Gate BG3: self-check of lock.mjs. Run two at once; the second must start only after the first closed.
import { launch } from './lock.mjs';

const tag = process.argv[2] ?? 'x';
const browser = await launch();
console.log(tag, 'got browser', new Date().toISOString());
await new Promise((r) => setTimeout(r, 3000));
await browser.close();
console.log(tag, 'closed', new Date().toISOString());
