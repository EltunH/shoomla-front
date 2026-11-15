"""Set i18n texts for group F1 (owner Q128 / Q140 a): one JSON file of {locale: {dotted.key: [old_substring, new_text]}}.
Each old_substring must be in the current value (guards against a wrong key). Keeps the files' 2-space format.
Usage: python -I scripts/parity/s3-f1/set-texts.py <changes.json>
"""
import json
import sys

changes = json.load(open(sys.argv[1], encoding='utf8'))
for locale, items in changes.items():
    path = f'src/shared/i18n/locales/{locale}.json'
    data = json.load(open(path, encoding='utf8'))
    for key, (old, new) in items.items():
        *parents, leaf = key.split('.')
        node = data
        for part in parents:
            node = node[part]
        if old not in node[leaf]:
            sys.exit(f'{locale} {key}: «{old}» not in «{node[leaf]}»')
        node[leaf] = new
    with open(path, 'w', encoding='utf8', newline='') as out:
        out.write(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
    print(locale, len(items), 'set')
