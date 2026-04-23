# 006 — Facts are axis- and framing-aware; cache key is entryId:framingId

Date: —
Status: accepted
Applies to: A3, S2, S3

## Context

Facts on demand (Call 3) initially appeared to be per-entry trivia. But facts must reflect the active axis and framing — a fact about a Bicycle under "mechanical complexity" differs from one under "historical impact." Without framing-awareness, cached facts would be misleading when the user reframes.

## Decision

Call 3 receives the active framing as a parameter. Facts are generated through the lens of the active axis and framing, not as general trivia. The facts cache key is `entryId:framingId` — not `entryId` alone. Changing the framing invalidates the cached facts for that entry.

## Consequences

Cache invalidation on reframe is required — all facts keyed to the old `framingId` are stale. The A3 route must accept framing as a parameter. S2's `factsCache` shape is a flat record keyed by `"entryId:framingId"` (O(1) access, straightforward framing-based sweep). S3's enqueue logic must include `framingId` in its deduplication check.
