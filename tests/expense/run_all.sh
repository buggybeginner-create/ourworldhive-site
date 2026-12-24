#!/bin/sh
# Repeatable proof for expense-tracker.html. Needs python3 + playwright + chromium.
# Usage: sh tests/expense/run_all.sh [path-to-expense-tracker.html]
H=$(cd "$(dirname "${1:-expense-tracker.html}")" && pwd)/$(basename "${1:-expense-tracker.html}")
D=$(cd "$(dirname "$0")" && pwd)
node -e "const s=require('fs').readFileSync('$H','utf8');const m=[...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].sort((a,b)=>b[1].length-a[1].length)[0][1];require('fs').writeFileSync('/tmp/_et.js',m)" && node --check /tmp/_et.js && echo "SYNTAX OK"
for c in corpus corpus2 corpus3; do echo "== messages: $c"; CORP=$c python3 "$D/runc.py" "$H" 2>&1 | grep -E "FAIL|total"; done
for t in bal bal2 subdup plan bills_dedupe source_label investments sweep; do echo "== $t"; python3 "$D/$t.py" "$H" 2>&1 | tail -6 | cut -c1-200; done
echo "Known/accepted: corpus 1 fail (salary name), corpus2 1 fail (USD purchase not booked on purpose)."
