# Step 12 Eval Session Plan

## Token-minimizing run order

1. **A1 only** — Haiku, 11 cases, cheap. `USE_LIVE_API=true SKIP_A2=true node artifacts/prompt-eval/eval.mjs`
2. **A2 only** — Sonnet, 6 cases, all in one invocation so system prompt caches after the first call. `USE_LIVE_API=true SKIP_A1=true node artifacts/prompt-eval/eval.mjs`

Never run both together unless forced.

## Exit conditions (from exit-condition.md)

### A1
- [ ] All 11 cases match expected status
- [ ] No schema errors on any response
- [ ] Output tokens < 256 on every case

### A2 — Automated
- [ ] Schema valid on all 6 cases
- [ ] Entry count 5–10 on all cases
- [ ] Anchor placement correct on all cases
- [ ] Anchor has facts; non-anchors null — all cases
- [ ] Positions contiguous 1..n on all cases
- [ ] Reframe suggestions ≥ 2 on all cases
- [ ] System name: no axis language on all cases
- [ ] Search terms: no single-word vague terms on all cases

### A2 — Token profiling
- [ ] Token counts recorded for all 6 cases
- [ ] No case within 200 tokens of MAX_TOKENS_SPECTRUM (6000)
- [ ] MAX_TOKENS_SPECTRUM confirmed or updated in lib/spectrum/generate.ts

### A2 — Manual quality review
- [ ] Spectrum coherence
- [ ] Two-tier axis principle
- [ ] Anchor facts quality (one sentence, axis-aware, interesting)
- [ ] Search term specificity
- [ ] Edge case coherence (consciousness, paperclip)
- [ ] Framing influence on bicycle-framed vs unframed

### Wikimedia hit rate
- [ ] Hit rate tested against ≥ 2 live A2 responses
- [ ] ≥ 70% usable image URLs
- [ ] Hit rate recorded

### Prompt promotion
- [ ] A1 prompt copied/confirmed in lib/validate/validate.ts
- [ ] A2 prompt copied/confirmed in lib/spectrum/generate.ts
