# Purpose: read the owner export (read-only) and list which kvartals reach the B15 states: field materials «sahede»,
# wizard history, createdBy, maturity override, lakes listing kvartals (kvIds), irrigation lake moves, lease area.
# Usage: python -I data-probe.py "<path to agri-data-2026-11-03.json>"
import json, sys
from collections import Counter
sys.stdout.reconfigure(encoding="utf-8")
raw = json.load(open(sys.argv[1], encoding="utf-8"))
u = raw["agriUserData.v1"]
if isinstance(u, str):
    u = json.loads(u)
kvs = u.get("userKvartals") or {}
print("userKvartals type", type(kvs).__name__, "count", len(kvs))
items = kvs.items() if isinstance(kvs, dict) else [(k.get("id"), k) for k in kvs]
for kid, k in items:
    hist = k.get("history") or []
    print("KV", kid, k.get("farm"), k.get("product"), k.get("label"), "rows", k.get("rows"),
          "createdBy", k.get("createdBy"), "hist", len(hist), [h.get("action") for h in hist][:6],
          "waterSrc", k.get("waterSrc"), "matNote", (k.get("matNote") or "")[:30])
print()
print("userKvMature", u.get("userKvMature"))
print()
mats = u.get("userMaterials") or []
sah = [m for m in mats if m.get("state") == "sahede" and not m.get("cancelled") and not str(m.get("id", "")).startswith("tree-")]
print("field materials by kvId:", Counter(m.get("kvId") for m in sah))
for m in sah[:40]:
    print("  FM", m.get("kvId"), m.get("id"), m.get("name"), m.get("qty"), m.get("unit"), "price", m.get("price"), "rowRange", m.get("rowRange"), "loc", m.get("loc"), "farm", m.get("farm"))
print()
for g in (u.get("userGoller") or []):
    print("LAKE", g.get("id"), g.get("key"), g.get("name"), g.get("farm"), "kvIds", g.get("kvIds"), "archived", g.get("archived"))
print()
mv = u.get("userLakeMoves") or []
irr = [m for m in mv if m.get("kind") == "irr"]
print("irr moves by kvId:", Counter((m.get("kvId"), m.get("cancelled")) for m in irr))
for m in irr[:12]:
    print("  IRR", m.get("kvId"), m.get("date"), m.get("hours"), m.get("m3"), m.get("cancelled"), m.get("lake"))
print()
print("userSeasonStart", u.get("userSeasonStart"))
print("userKvArchive", u.get("userKvArchive"))
print("deletedKvartals", u.get("deletedKvartals"))
print("losses count", len(u.get("userLosses") or []), "ekme count", len(u.get("userEkmeler") or []))
print("userFarms", [(f.get("id"), f.get("name")) for f in (u.get("userFarms") or [])])
print("terminology", u.get("terminology"))
print("users", [(x.get("email"), x.get("role"), x.get("farms")) for x in (u.get("userSysUsers") or [])][:20])
