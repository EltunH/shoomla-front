"""Build src/mocks/contractDrift.ts entries from the record-mode output of the unit suite and e2e."""
import glob, json, re, sys
from collections import OrderedDict, Counter

repo, *records = sys.argv[1:]
MARK = '[contract-drift] '

found = OrderedDict()
sources = {}
OWN = 'apiContractBw8a.test.ts'  # the guard's own probes (bw8a keys, limit=101, no farmId) are not drift
for path in records:
    try:
        text = open(path, encoding='utf-8', errors='replace').read()
    except FileNotFoundError:
        continue
    source = 'e2e' if 'e2e' in path else '?'
    for line in text.splitlines():
        h = re.search(r'std(?:out|err) [|] (src/\S+)', line)
        if h:
            source = h.group(1)
            continue
        i = line.find(MARK)
        if i < 0:
            continue
        raw = line[i + len(MARK):].strip()
        try:
            e = json.loads(raw)
        except json.JSONDecodeError:
            continue
        k = (e['op'], e['kind'], e.get('key'))
        found[k] = e
        sources.setdefault(k, set()).add(source)

for k in list(found):
    if all(src.endswith(OWN) for src in sources[k]):
        del found[k]
unknown = [k for k in found if '?' in sources[k]]
if unknown:
    print('// WARNING records without a source header:', unknown, file=sys.stderr)

# Route drift: concrete paths -> a template: an id-like segment (a digit, a test or seed id) becomes {id}.
def is_id(seg):
    return bool(re.search(r'[0-9]', seg)) or seg.startswith(('unit-', 'pc-', 'u-')) or seg.endswith('-test') or seg == 'nope'

def template(path):
    parts = path.split('/')
    return '/'.join('{id}' if i > 1 and is_id(seg) else seg for i, seg in enumerate(parts))

entries = OrderedDict()
for (op, kind, key), e in found.items():
    if kind == 'route':
        method, path = op.split(' ', 1)
        op = f'{method} {template(path)}'
    entries[(op, kind, key)] = None

# Module of an operation: first path segment(s) after /v1.
MODULES = [
    ('BW8b', 'registry catalogues', ['units', 'loss-reasons', 'product-categories', 'products', 'varieties',
                                     'task-types', 'fin-categories', 'worker-categories', 'materials/catalog']),
    ('BW8c', 'parties / employees', ['parties', 'employees', 'imports/parties', 'imports/employees']),
    ('BW8d', 'farm scope, settings, users', ['farms', 'farm-settings', 'users', 'roles', 'auth', 'audit',
                                              'cash-permissions', 'organisation', 'org']),
    ('BW8e', 'land / tenure', ['parcels', 'lakes', 'tenure', 'landowners', 'lease']),
    ('BW8f', 'plantings', ['plantings', 'seasons', 'losses']),
    ('BW8g', 'field work / attendance', ['work-entries', 'attendance-days', 'imports/work-entries', 'work-plans']),
    ('BW8h', 'materials / tara', ['materials', 'stock-disposals', 'purchases', 'tara', 'stock', 'stock-transfers',
                                  'stocktakes', 'imports/stock']),
    ('BW8i', 'machinery', ['machines', 'fuel', 'machinery']),
    ('BW8j', 'finance', ['finance', 'accounts', 'payments', 'cash', 'salaries', 'payroll', 'exports', 'balances',
                         'cash-operations', 'cash-counts', 'inter-farm']),
]

def module_of(op):
    path = op.split(' ', 1)[1][len('/v1/'):]
    best = None
    for slice_, name, prefixes in MODULES:
        for pre in prefixes:
            if path == pre or path.startswith(pre + '/'):
                if best is None or len(pre) > best[2]:
                    best = (slice_, name, len(pre))
    return (best[0], best[1]) if best else ('BW8?', 'unmapped')

# AN-n near the path in the feature api files (route drift notes).
api_files = glob.glob(repo + '/src/features/**/api/*.ts', recursive=True)
api_text = {f: open(f, encoding='utf-8').read().splitlines() for f in api_files}

def an_for(path):
    short = path[len('/v1'):]
    stem = re.sub(r'/\{id\}.*$', '', short)
    for f, lines in api_text.items():
        for i, line in enumerate(lines):
            if f"'{short}'" in line or f"`{short}`" in line or (stem != short and f"`{stem}/${{" in line):
                window = ' '.join(lines[max(0, i - 4): i + 1])
                ids = sorted(set(re.findall(r'AN-\d+', window)), key=lambda x: int(x[3:]))
                if ids:
                    return ', '.join(ids)
    return None

def note(op, kind, key):
    if kind == 'query':
        return f'sends `{key}`, the operation does not declare it'
    if kind == 'required':
        return f'leaves out `{key}`, the operation requires it'
    if kind == 'body':
        return f'body key `{key}` is not in the request DTO'
    if kind == 'limit':
        return 'asks for a page above the maximum'
    an = an_for(op.split(' ', 1)[1])
    return 'not in the contract' + (f' ({an})' if an else '')

rows = []
for (op, kind, key) in entries:
    slice_, name = module_of(op)
    rows.append((slice_, name, op, kind, key))
rows.sort(key=lambda r: (r[0], r[2], ['route', 'required', 'query', 'body', 'limit'].index(r[3]), r[4] or ''))

out = []
current = None
for slice_, name, op, kind, key in rows:
    if slice_ != current:
        out.append(f'  // {slice_}: {name}')
        current = slice_
    parts = [f"op: '{op}'"]
    if key is not None:
        parts.append(f"key: '{key}'")
    parts.append(f"kind: '{kind}'")
    parts.append(f"slice: '{slice_}'")
    parts.append(f"note: {json.dumps(note(op, kind, key), ensure_ascii=False)}".replace('"', "'", 1)[:-1] + "'" if "'" not in note(op, kind, key) else f"note: {json.dumps(note(op, kind, key), ensure_ascii=False)}")
    out.append('  { ' + ', '.join(parts) + ' },')

print('\n'.join(out))
c = Counter((r[0], r[3]) for r in rows)
for k in sorted(c):
    print('//', k, c[k], file=sys.stderr)
print('// total', len(rows), file=sys.stderr)
