import json,sys
import sys; sys.stdout.reconfigure(encoding="utf-8")
oa=json.load(open('api/openapi.json',encoding='utf-8'))
S=oa['components']['schemas']
for n in sys.argv[1:]:
    s=S[n]; req=s.get('required',[])
    print('###',n)
    for k,v in s.get('properties',{}).items():
        print('  ',k,'REQ' if k in req else 'opt', json.dumps({x:y for x,y in v.items() if x!='description'})[:160], '|', (v.get('description') or '')[:140])
