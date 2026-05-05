# ADR-012 — Prompt Injection Mitigation Controls

**Date:** 2026-05-05  
**Status:** Accepted

## Context

Three API routes (Call 1, Call 2, Call 3) accept user-typed input and forward it to Claude. Two injection surfaces exist: (1) the input itself reaching the system prompt, where an attacker could attempt to override instructions; (2) Claude's JSON response being deserialized directly into app state without validation, allowing a malformed or injected response to corrupt state.

Security controls were specified in `docs/architecture/api.md` at A1 and A2 session time. This ADR formalizes those controls as an architectural decision.

## Decision

Three controls applied uniformly across all API routes:

1. **Input length enforced at route boundary** — max 200 chars enforced before forwarding to Claude. Prevents prompt-stuffing attacks regardless of what the client sends.

2. **User input in user turn only** — raw user input is placed in the `user` message turn only; it is never interpolated into the system prompt. System prompts contain developer-controlled instructions only. This applies to all three calls, including the framing identifier in Call 3.

3. **Response validated before state hydration** — JSON responses are validated against a Zod schema before any state hydration occurs. Malformed or non-conforming responses are rejected and surfaced as an error rather than merged into state.

Rate limiting (Vercel Edge / Upstash Ratelimit) is a fourth layer specific to Call 2 and is documented in `docs/architecture/api.md` — it is deployment infrastructure, not an architectural pattern, so it is not governed here.

## Consequences

- System prompts remain developer-controlled regardless of user input content.
- State hydration is gated on schema validity; a bad Claude response cannot corrupt app state silently.
- The 200-char input cap is enforced at the route boundary, not in the client — client-side limits are a UX convenience only.
- All three controls are zero-dependency: no external library required beyond Zod (already planned for integration).
