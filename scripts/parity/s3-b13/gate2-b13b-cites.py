# Round 2: print every file:line cited in the inventory draft, with the line it points at (read only).
import re, pathlib
root = pathlib.Path(r"C:\Users\user\Desktop\Shoomla Front")
inv = (root / "docs/inventory/drafts/land-all-detail.md").read_text(encoding="utf-8")
seen = set()
for m in re.finditer(r"((?:src|docs)/[\w./-]+\.(?:tsx?|md)):(\d+)", inv):
    path, line = m.group(1), int(m.group(2))
    if (path, line) in seen:
        continue
    seen.add((path, line))
    f = root / path
    if not f.exists():
        print(f"MISSING {path}:{line}")
        continue
    lines = f.read_text(encoding="utf-8").splitlines()
    text = lines[line - 1].strip() if line <= len(lines) else "<past end>"
    print(f"{path}:{line}: {text[:150]}")
