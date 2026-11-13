import json, re, sys
sys.stdout.reconfigure(encoding='utf-8')
src = sys.argv[1]
for line in open(src, encoding='utf-8'):
    tag, _, rest = line.rstrip('\n').partition(': ')
    if 'detail rows' in tag:
        try:
            rows = json.loads(rest)
        except Exception:
            print(tag, rest[:200]); continue
        ring = [r for r in rows if 'inset' in r]
        print(tag, 'rows', len(rows), 'ring', len(ring))
        for r in rows:
            n = int(re.match(r'Cərgə (\d+)', r).group(1))
            if n in (1, 2, 10, 45, 46, 50, 51, 59, 60, 61, 64, 75, 76, 84) or ('inset' in r and len(ring) < 25):
                print('   ', r.replace(' bg rgba(0, 0, 0, 0)', ''))
    elif 'panel' in tag and rest.startswith('{'):
        d = json.loads(rest)
        print(tag, d['box'][:24], 'chipsRow', (d['chipsRow'] or '')[:24])
        print('    chips', [c.split('»')[0] + '» ' + c.split(' ')[-0 if False else 1] for c in d['chips']])
        print('    hits', [h.split('» ')[0] + '» ' + h.split('» ')[1].split(' ')[0] + ' ' + h.split('» ')[1].split(' ')[1] for h in d['hits']])
    else:
        print(tag, rest[:400])
