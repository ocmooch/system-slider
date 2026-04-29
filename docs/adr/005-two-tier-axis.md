# 005 — Two-tier axis principle: default orients, reframes surprise

Date: —
Status: accepted
Applies to: A2

## Context

Claude generates a spectrum along an axis. Without encoding a distinction between the primary axis and reframe suggestions, Claude may produce similar axes for both — making reframes feel like minor variations rather than genuine revelations. The product intent is that reframes should surface axes the user wouldn't have thought to ask for.

## Decision

The Call 2 prompt must explicitly encode the two-tier axis principle: the primary axis places entries along the most natural, grounding dimension; reframe suggestions offer creative, curiosity-driven axes that surprise. The initial axis should orient the user; the reframes should reveal something they didn't expect.

## Consequences

A2 prompt engineering must implement this distinction explicitly. Reframe suggestions that feel like incremental variations of the primary axis are a failure mode. This principle is the quality bar for evaluating Call 2 output during prompt engineering work.

When the axis sort feature is implemented, the same distinction applies: sort options should produce intellectually interesting reorderings specific to the anchor/system pair, not generic or alphabetical fallbacks.
