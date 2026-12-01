import json,sys
oa=json.load(open('api/openapi.json',encoding='utf-8'))
S=oa['components']['schemas']
def keys(ref,depth=0,seen=None):
    name=ref.split('/')[-1]; s=S[name]
    out={}
    for k,v in s.get('properties',{}).items():
        t=v.get('$ref') or (v.get('items',{}) or {}).get('$ref') or v.get('type')
        if 'allOf' in v: t=v['allOf'][0].get('$ref')
        if 'oneOf' in v or 'anyOf' in v: t=str([x.get('$ref',x.get('type')) for x in v.get('oneOf',v.get('anyOf'))])
        out[k]=(str(t).split('/')[-1], 'REQ' if k in s.get('required',[]) else 'opt', v.get('nullable',''), v.get('enum',''))
    return name,out
for p,ops in oa['paths'].items():
    if not any(x in p for x in ['work-entries','attendance','machines/options','fuel-tanks/options','machine-types']): continue
    for m,op in ops.items():
        print('==',m.upper(),p)
        for prm in op.get('parameters',[]):
            print('   param',prm['name'],prm.get('in'),prm.get('required'),prm.get('schema',{}).get('enum',''))
        rb=op.get('requestBody',{}).get('content',{}).get('application/json',{}).get('schema',{})
        if '$ref' in rb: print('   body',keys(rb['$ref']))
        for code,r in op.get('responses',{}).items():
            sc=r.get('content',{}).get('application/json',{}).get('schema',{})
            ref=sc.get('$ref') or json.dumps(sc)[:200]
            print('   resp',code,ref.split('/')[-1] if isinstance(ref,str) else ref)
for n in sys.argv[1:]:
    print(keys('#/'+n))
