# Exit Condition Evaluation — A3: Call 3 — Facts on Demand

> Complete this evaluation after the artifact has been tested in the browser. Fill out inline in chat, then write to `artifacts/{spike-id}/exit-condition.md` before beginning the post-build summary.

---

## Exit condition

Running `node artifacts/a3-call-3/spike.js` completes all four test cases. Each case produces a response that (a) parses against `{ results: Array<{ id: string, facts: string }> }` without error, (b) contains the correct number of results, and (c) each result has a non-empty string `facts`. The malformed-response case confirms the validator rejects and does not pass through bad data. All four cases exit green.

---

## Result

**Met**
