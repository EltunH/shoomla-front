# Purpose: list the owner data kvartal key order with farm, bag name and archive flag (prototype chip / hit order check).
# Usage: python -I keys.py <owner-data.json>
import json, sys
d = json.load(open(sys.argv[1], encoding='utf-8'))
for top in ['agriUserData.v1', 'shoomlaDemo.v1']:
    v = d[top]
    v = json.loads(v) if isinstance(v, str) else v
    print(top, list(v.keys())[:80] if isinstance(v, dict) else type(v))
    kv = v.get('kvartals') if isinstance(v, dict) else None
    if kv:
        for k, x in kv.items():
            print(' ', k, x.get('farm'), x.get('bag'), x.get('product'), x.get('label'), x.get('archived'), x.get('status'))
    if isinstance(v, dict) and 'farms' in v:
        print(' farms', [(f.get('id'), f.get('name')) for f in v['farms']] if isinstance(v['farms'], list) else v['farms'])
