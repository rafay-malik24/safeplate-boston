"""Tick Phase 1B items in docs/PLAN.md: python scripts/plan-tick.py E01 E12 F1a ..."""
import re, sys
p = 'docs/PLAN.md'
s = open(p, encoding='utf8').read()
for item in sys.argv[1:]:
    s, n = re.subn(r'\[ \] (' + re.escape(item) + r')\b', r'[x] \1', s)
    print(item, 'ticked' if n else 'NOT FOUND')
open(p, 'w', encoding='utf8').write(s)
