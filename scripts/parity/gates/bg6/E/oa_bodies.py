# Gate BG6 checker E: prints the openapi request bodies (keys, required, min/max) of the finance writes in BW8j1 .. J4.
# Usage: python -I scripts/parity/gates/bg6/E/oa_bodies.py > <scratch>/E-oa-bodies.txt
import json
import pathlib

root = pathlib.Path(__file__).resolve().parents[5]
spec = json.loads((root / 'api' / 'openapi.json').read_text(encoding='utf-8'))
schemas = spec['components']['schemas']
OPS = [
    ('post', '/v1/cash-operations'), ('post', '/v1/cash-operations/{id}/cancel'), ('post', '/v1/cash-counts'),
    ('post', '/v1/payments'), ('post', '/v1/payments/wages'), ('post', '/v1/payments/employees'),
    ('post', '/v1/payments/{id}/cancel'), ('post', '/v1/finance/events'), ('post', '/v1/finance/events/{id}/cancel'),
    ('post', '/v1/finance/sales'), ('put', '/v1/finance/sales/{id}/reminder'), ('post', '/v1/purchases/{id}/void'),
    ('get', '/v1/accounts/cash'), ('get', '/v1/accounts/cashbook'), ('get', '/v1/cash-operations'),
    ('get', '/v1/balances'), ('get', '/v1/balances/{partyId}'), ('get', '/v1/finance/events'),
    ('get', '/v1/finance/events/{id}'), ('get', '/v1/fin-categories'), ('get', '/v1/users/cash-persons'),
    ('get', '/v1/balances/wages'), ('get', '/v1/balances/employees'), ('get', '/v1/balances/nisye'),
    ('get', '/v1/finance/payroll-today'), ('get', '/v1/finance/salaries/pending'),
    ('patch', '/v1/finance/events/{id}/business-date'), ('post', '/v1/finance/other-income'),
]


def deref(s):
    while isinstance(s, dict) and '$ref' in s:
        s = schemas[s['$ref'].split('/')[-1]]
    return s


def describe(s, depth=0):
    s = deref(s)
    out = []
    req = set(s.get('required', []))
    for k, v in (s.get('properties') or {}).items():
        v2 = deref(v)
        lim = {x: v2[x] for x in ('minLength', 'maxLength', 'minimum', 'maximum', 'enum', 'format') if x in v2}
        out.append('  ' * depth + f"  {k}{'*' if k in req else ''} {v2.get('type', '')} {lim if lim else ''}")
        if v2.get('type') == 'array' and depth < 2:
            out += describe(v2.get('items', {}), depth + 2)
    return out


for method, path in OPS:
    op = spec['paths'].get(path, {}).get(method)
    if not op:
        print(f'{method.upper()} {path}: NOT IN OPENAPI')
        continue
    print(f'{method.upper()} {path}')
    for p in op.get('parameters', []):
        sch = deref(p.get('schema', {}))
        lim = {x: sch[x] for x in ('minLength', 'maxLength', 'maximum', 'enum', 'format') if x in sch}
        print(f"  ?{p['name']}{'*' if p.get('required') else ''} ({p['in']}) {lim if lim else ''}")
    body = op.get('requestBody', {}).get('content', {}).get('application/json', {}).get('schema')
    if body:
        print('\n'.join(describe(body)))
    codes = sorted(op.get('responses', {}).keys())
    print('  responses', codes)
