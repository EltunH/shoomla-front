# Round 2: summarise words-fail outputs (request count, last request, every logged state) into one UTF-8 file.
import json, pathlib, sys
d = pathlib.Path(sys.argv[1])
out = []
for f in sorted(d.glob(sys.argv[2] if len(sys.argv) > 2 else "words-*.txt")):
    t = f.read_text(encoding="utf-8")
    lines = t.split("\n")
    out.append(f"=== {f.name}: {lines[0]}")
    req = [l for l in lines if l.startswith("requests")]
    r = json.loads(req[0][9:]) if req else []
    out.append(f"requests {len(r)}: {', '.join(x.split(' ')[0] for x in r)} ms")
    i = t.find("states ")
    if i >= 0:
        for s in json.loads(t[i + 7:]):
            out.append(f"  {s['ms']:>6} {s['k'][:200]}")
pathlib.Path(sys.argv[3]).write_text("\n".join(out) + "\n", encoding="utf-8")
