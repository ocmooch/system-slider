# Exit Condition Evaluation — S5: Server-side Cache

---

## Exit condition

Running `node artifacts/s5-server-cache/spike.js` confirms all five test groups green:
1. Repeated call for same concept returns cached response — handler invoked exactly once
2. Distinct concepts each invoke the handler independently, producing separate cache entries
3. Case/whitespace variants (`"Bicycle"`, `"bicycle"`, `"BICYCLE"`, `" Bicycle "`) all collapse to the same cache entry — handler invoked once for all four
4. Absent framing and empty-string framing produce the same cache key
5. Same concept with distinct framings produces distinct cache entries, each invoking the handler once

---

## Result

**Met**
