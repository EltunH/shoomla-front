# Gate BG3 round 1, checker B: the openapi facts the BW8e / BW5 rows cite (api/openapi.json, backend cdf4568).
# Usage: python -I scripts/parity/gates/bg3/B/B-openapi.py > scripts/parity/gates/bg3/B/out/B-openapi.txt
import json
import sys

sys.stdout.reconfigure(encoding='utf-8')
spec = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'api/openapi.json', encoding='utf-8'))
schemas = spec['components']['schemas']


def props(name):
    s = schemas[name]
    return {k: ('*' if k in s.get('required', []) else '') + json.dumps(v, ensure_ascii=False)[:160] for k, v in s.get('properties', {}).items()}


for name in ['CreateParcelRequestDTO', 'UpdateParcelRequestDTO', 'ParcelTenureFieldsDTO', 'UpdateParcelTenureRequestDTO',
             'ParcelTenureResponseDTO', 'LeaseScheduleResponseDTO', 'FarmResponseDTO', 'LakeResponseDTO', 'ParcelResponseDTO']:
    if name not in schemas:
        print(name, 'MISSING')
        continue
    print('##', name)
    for k, v in props(name).items():
        print('  ', k, v)

for path in ['/v1/parcels', '/v1/parcels/{id}', '/v1/parcels/{id}/tenure', '/v1/parcels/{id}/lease-schedule', '/v1/lakes',
             '/v1/farms/{id}', '/v1/lakes/options', '/v1/parcels/{id}/links', '/v1/parcels/preview', '/v1/parcels/{id}/trellis',
             '/v1/parcels/{id}/timeline', '/v1/parcels/{id}/row-list', '/v1/parcels/variety-finder', '/v1/farms/rollup',
             '/v1/parcels/groups', '/v1/exports']:
    item = spec['paths'].get(path)
    if item is None:
        print('PATH', path, 'MISSING')
        continue
    for method, op in item.items():
        if method not in ('get', 'post', 'patch', 'put', 'delete'):
            continue
        params = [(p['name'], p['in'], p.get('required', False)) for p in op.get('parameters', [])]
        body = op.get('requestBody', {}).get('content', {}).get('application/json', {}).get('schema', {})
        print('PATH', method.upper(), path, 'params', params, 'body', body.get('$ref', body)[-60:] if body else None)
print('parcel-ish paths:', sorted(p for p in spec['paths'] if 'parcel' in p or 'lake' in p or 'tenure' in p or '/farms' in p))
