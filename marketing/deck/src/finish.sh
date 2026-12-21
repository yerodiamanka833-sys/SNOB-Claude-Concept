#!/usr/bin/env bash
# Re-check every web number against its page, then rebuild and render the deck.
# Run from a session whose network can reach the source sites.
set -euo pipefail
cd "$(dirname "$0")"
SKILL=$(dirname "$(dirname "$(find / -path '*hire-your-mck/scripts/check.py' 2>/dev/null | head -1)")")
python3 build_deck.py cand.json --candidate
python3 "$SKILL/scripts/verify.py" cand.json --write || true
python3 - <<'PY'
import json, pathlib
c = json.loads(pathlib.Path("cand.json").read_text())
old = json.loads(pathlib.Path("verified.json").read_text()) if pathlib.Path("verified.json").exists() else {}
for d in c["data_points"]:
    v = d.get("verified")
    if v and d["id"] not in old:
        old[d["id"]] = v
pathlib.Path("verified.json").write_text(json.dumps(old, indent=1))
bad = {k: v["result"] for k, v in old.items() if v.get("result") != "match"}
print("not matched (open the page and re-quote, fix or replace):", bad)
PY
python3 build_deck.py ../snob-launch.json
python3 "$SKILL/scripts/check.py" ../snob-launch.json
python3 "$SKILL/scripts/render.py" ../snob-launch.json --out .. --theme navy
