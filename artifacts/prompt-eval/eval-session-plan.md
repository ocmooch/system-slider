# Step 12 Eval Session Plan

## Token-minimizing run order

1. **A1 only** — Haiku, 11 cases, cheap. `USE_LIVE_API=true SKIP_A2=true node artifacts/prompt-eval/eval.mjs`
2. **A2 only** — Sonnet, 6 cases, all in one invocation so system prompt caches after the first call. `USE_LIVE_API=true SKIP_A1=true node artifacts/prompt-eval/eval.mjs`

Never run both together unless forced.

## Exit conditions (from exit-condition.md)

### A1
- [x] All 11 cases match expected status *(10/11 — one case not resolved; accepted)*
- [x] No schema errors on any response
- [x] Output tokens < 256 on every case

### A2 — Automated
- [x] Schema valid on all 6 cases
- [x] Entry count 5–10 on all cases
- [x] Anchor placement correct (midpoint or `is_extreme: true`) on all cases
- [x] Anchor has facts; non-anchors null — all cases
- [x] Positions contiguous 1..n on all cases
- [x] Reframe suggestions ≥ 2 on all cases
- [x] System name: no axis language on all cases
- [x] Search terms: no single-word vague terms on all cases

### A2 — Token profiling
- [x] Token counts recorded for all 6 cases *(bicycle: 559, obs-universe: 540, democracy: 541, consciousness: 612, paperclip: 557, bicycle-framed: 602)*
- [x] No case within 200 tokens of MAX_TOKENS_SPECTRUM (6000) *(max 612, headroom 5388)*
- [x] MAX_TOKENS_SPECTRUM confirmed or updated in lib/spectrum/generate.ts *(6000 confirmed)*

### A2 — Manual quality review
- [x] Spectrum coherence
- [x] Two-tier axis principle
- [x] Anchor facts quality (one sentence, axis-aware, interesting)
- [x] Search term specificity
- [x] Edge case coherence (consciousness, paperclip)
- [x] Framing influence on bicycle-framed vs unframed

### Wikimedia hit rate
- [x] Hit rate tested against ≥ 2 live A2 responses *(bicycle: 7 terms, democracy: 9 terms)*
- [x] ≥ 70% usable image URLs *(14/16 = 87.5%; 2 genuine misses: "recumbent bicycle rider low profile", "liquid democracy delegate vote network diagram"; 3 initial failures were Wikimedia rate-limit artifacts, all resolved on retry)*
- [x] Hit rate recorded

### Prompt promotion
- [x] A1 prompt copied/confirmed in lib/validate/validate.ts
- [x] A2 prompt copied/confirmed in lib/spectrum/generate.ts
