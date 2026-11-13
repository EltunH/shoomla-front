# Purpose: print selected rows of docs/API_NEEDS.md with the padding stripped (read-only).
# Usage: python -I an.py 13 17 19 ...
import sys, re
sys.stdout.reconfigure(encoding="utf-8")
path = r"C:\Users\user\Desktop\Shoomla Front\docs\API_NEEDS.md"
want = set(sys.argv[1:])
for line in open(path, encoding="utf-8"):
    m = re.match(r"^\| AN-(\d+)\s", line)
    if m and m.group(1) in want:
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        print(" || ".join(cells)[:2500])
        print()
