# Exit Condition — Step 12: Prompt Engineering

Step 12 is complete when every criterion below is met and checked off. Criteria are evaluated by running `USE_LIVE_API=true node artifacts/prompt-eval/eval.mjs` and reviewing its output. Update this document after each iteration run.

---

## A1 — Pre-flight Validation

All 11 eval cases return the expected status classification (`CLEAN`, `CORRECTED`, `AMBIGUOUS`, `GIBBERISH`). Schema passes on every response. Token usage stays within the 256-token budget.

- [ ] All 11 cases match expected status
- [ ] No schema errors on any response
- [ ] Output tokens < 256 on every case

---

## A2 — Spectrum Generation: Automated Checks

All automated quality checks pass across all 5 concept cases (bicycle, observable universe, democracy, consciousness, paperclip). The framing case (bicycle + framing) passes separately.

- [ ] Schema valid on all 6 cases
- [ ] Entry count 5–10 on all cases
- [ ] Anchor placement correct (midpoint or `is_extreme: true`) on all cases
- [ ] Anchor has facts; all non-anchors have `null` — on all cases
- [ ] Positions contiguous 1..n on all cases
- [ ] Reframe suggestions ≥ 2 on all cases
- [ ] System name: no axis language detected on all cases
- [ ] Search terms: no single-word vague terms flagged on all cases

---

## A2 — Spectrum Generation: Token Profiling

Output token counts are profiled across all 6 cases. `MAX_TOKENS_SPECTRUM` is confirmed at 6000 or revised to a value that provides ≥ 500 tokens of headroom on the largest observed response, with the revised value updated in `lib/spectrum/generate.ts`.

- [ ] Token counts recorded for all 6 cases
- [ ] No case within 200 tokens of `MAX_TOKENS_SPECTRUM`
- [ ] `MAX_TOKENS_SPECTRUM` confirmed or updated in production file

---

## A2 — Spectrum Generation: Manual Quality Review

Reviewed by the user after at least one full eval run. Each criterion applies across all 5 concept cases.

- [ ] **Spectrum coherence:** Entries make sense together on the chosen axis; no obvious gaps or misplacements
- [ ] **Two-tier axis principle:** Primary axis is grounding and natural; reframe suggestions are creative and surprising, not obvious extensions of the same axis
- [ ] **Anchor facts:** One sentence, axis-aware, genuinely interesting — not a generic Wikipedia summary
- [ ] **Search terms:** Concrete enough to return a relevant Wikimedia image (specific noun phrases, not abstract or generic single words)
- [ ] **Edge case coherence:** `consciousness` and `paperclip` produce valid, interesting spectrums — not degenerate, incoherent, or with forced peers
- [ ] **Framing influence:** The bicycle-with-framing response is noticeably different from the unframed version; facts and reframe suggestions reflect the lens

---

## Wikimedia Hit Rate

After at least one live A2 run, run `fetchEntryImage` against the `search_term` values from at least two responses (bicycle + one other concept). A hit rate of ≥ 70% usable images (non-null return from the adapter) is acceptable to move on. If below threshold, iterate the `search_term` instruction in the A2 prompt.

- [ ] Hit rate tested against ≥ 2 live A2 responses
- [ ] ≥ 70% of entries return a usable image URL
- [ ] Hit rate recorded: ______

---

## Prompt Promotion

Once all criteria above are checked, the winning prompts are copied from `eval.mjs` back to the production files.

- [ ] A1 prompt copied to `lib/validate/validate.ts:SYSTEM_PROMPT` (or confirmed unchanged)
- [ ] A2 prompt copied to `lib/spectrum/generate.ts:SYSTEM_PROMPT` (or confirmed unchanged)

---

## Result

*(Fill in when all criteria above are checked)*

**Met / Not met**
