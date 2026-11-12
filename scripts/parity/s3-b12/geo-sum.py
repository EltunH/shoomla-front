# Short view of kpi-geo.mjs outputs: per state the KPI grid, each card's visible texts / bar / segments, the summaries.
# Usage: python -X utf8 scripts/parity/s3-b12/geo-sum.py <out file> [...]
import json
import sys

for name in sys.argv[1:]:
    for line in open(name, encoding="utf-8"):
        tag, _, body = line.partition(": ")
        try:
            data = json.loads(body)
        except ValueError:
            print(name, line[:200].rstrip())
            continue
        print("==", tag)
        kpi = data["kpi"]
        if not kpi:
            print("  kpi: none")
        else:
            print("  grid", kpi["grid"])
            for card in kpi["cards"]:
                texts = [(t["t"], t["x"], t["y"], t["w"], t["h"], t["f"]) for t in card["texts"] if t["w"] > 1]
                print("  card", card["box"]["w"], "x", card["box"]["h"], texts)
                if card.get("bar"):
                    print("    bar", card["bar"], "segs", card["segs"])
        for summary in data["sums"]:
            print("  sum", summary)
