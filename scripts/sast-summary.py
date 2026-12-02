#!/usr/bin/env python3
import json, sys
try:
    data=json.load(open(sys.argv[1],encoding="utf-8"))
    rows=data["results"];errors=data["errors"]
    if not isinstance(rows,list) or not isinstance(errors,list):raise ValueError()
except (OSError,ValueError,KeyError,TypeError):
    raise SystemExit("FAIL SAST report unavailable")
for row in rows:print("FINDING",row.get("check_id"),row.get("path"),row.get("start",{}).get("line"))
print(f"Semgrep targeted AST rules: {len(rows)} findings, {len(errors)} scanner errors")
sys.exit(bool(rows or errors))
