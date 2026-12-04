// AV part A: D-16 (PHI entry wording in the sale drawer). The PHI box needs a harvest with an open PHI flag, which the
// owner data lacks (wiki/prototype/Finance Income Drawer Logic.md:200), so this compares the two templates from source:
// prototype P:15651 (entry = docNo · date · partiya a – b · the harvest's phiKen.msg ≤ 80 chars) and P:15047 (that msg),
// against the app's az `finance.incomeForm.phiEntry`. Usage: node scripts/parity/av/a-d16.mjs
import { readFileSync } from 'node:fs';
import { show, save } from './a-lib.mjs';

const proto = readFileSync('sources/agri FMS.dc.html', 'utf8').split('\n');
const az = JSON.parse(readFileSync('src/shared/i18n/locales/az.json', 'utf8'));
const entry = proto[15650].match(/_giPhiHits\.slice\(0,3\)\.map\(w=>\((.*?)\)\)\.join/);
show('P:15651 entry expression', entry ? entry[1] : 'not found');
const msg = proto[15046].match(/return worst\?\((.*?)\):''/);
show('P:15047 phiKen.msg template', msg ? msg[1] : 'not found');
show('app az finance.incomeForm.phiEntry', az.finance.incomeForm.phiEntry);
show('app az finance.incomeForm.phiText', az.finance.incomeForm.phiText);
save('D-16');
