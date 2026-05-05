# Pre-Build Declaration — Step 16: Performance Audit

## Session goal

Audit runtime performance of the assembled Next.js application. Confirm scroll frame rate, API response times, star field behavior on mid-range hardware, and production bundle size. Document findings; fix any regressions that are clearly addressable in session.

---

## Current state

All spike components complete. Step 15 mobile testing pass complete (or in progress). App runs on mock mode for development; live API calls available with `USE_LIVE_API=true`. Star field performance on mid-range Android has been flagged as a "watch closely" risk in `docs/_progress.md` since the U6 design phase.

---

## Audit areas

### 1. Scroll frame rate

**Target:** 60fps during momentum scroll, chrome drag, and facts panel transition

**Method:**
- Chrome DevTools → Performance tab → record 5 seconds of scroll interaction
- Look for: long tasks (>50ms), dropped frames, GC pauses
- Check: RAF loop is the only animation driver (no competing `setInterval`, CSS transitions that conflict)

**Key risk:** Entries rendering with continuous `distanceFromCenter` computation on every RAF tick. If frame budget is tight, identify whether entry re-render cost or canvas draw cost (U6) is the bottleneck.

**Acceptable outcome:** 60fps steady state; occasional drops on load acceptable; sustained sub-30fps is a bug.

---

### 2. Star field performance

**Target:** 60fps with star field enabled; clean disablement via `ENABLE_STAR_FIELD = false`

**Method:**
- Test on mid-range Android (3–4 year old device, budget tier)
- Chrome Remote Debugging → Performance panel
- Try: reduce `STAR_LAYERS`, reduce star density per layer if needed
- Confirm: `ENABLE_STAR_FIELD = false` produces zero canvas overhead (no RAF, no DOM node)

**Decision gate:** If star field cannot hold 60fps on mid-range Android at acceptable visual quality, ship with `ENABLE_STAR_FIELD = false` for demo and document the threshold.

---

### 3. API response times

**Setup:** `USE_LIVE_API=true`; measure with `curl -w "%{time_total}"` or browser Network tab

| Route | Target | Notes |
|---|---|---|
| `POST /api/validate` | < 500ms | Haiku; simple classification |
| `POST /api/spectrum` | < 4s cold; < 50ms cached | Sonnet; prompt caching active |
| `POST /api/spectrum` (cache hit) | < 50ms | `unstable_cache` wrapper in `lib/spectrum/cache.ts` |
| `POST /api/facts` | < 2s | Haiku; batch facts, framing-aware |

**Cache cold-start note:** `unstable_cache` is process-local — cache dies on every Vercel deploy. This is expected for the demo. Document the pre-warm procedure (see Step 17 demo setup checklist).

---

### 4. Bundle size

**Method:** `npm run build` → review `.next/` output sizes

**Target:** Main client bundle < 150kB gzipped

**Expected:** Low — spike artifacts are vanilla JS; no heavy client libraries imported. Main bundle should contain only Next.js runtime, React, and app logic.

**Check for:** Any accidental server-side library leaking into the client bundle (Anthropic SDK must never be in the client bundle — enforced by Next.js route handler pattern, but verify).

```bash
npm run build
# Review the "First Load JS" column in build output
# Flag any route with unexpectedly large bundle size
```

---

### 5. Cache cold-start behavior

Document (do not fix — expected behavior):

- First request for any concept fires a full Claude call; no cache hit
- Vercel serverless: cache does not survive between function invocations or deploys
- Expected for demo: pre-warm cache with demo concepts immediately before presenting

This is a known limitation tracked in `docs/_progress.md` ("In-memory cache cold-start — dies on every Vercel deploy. Expected for demo; document it."). Upstash/Redis is the future fix.

---

## Exit conditions

| # | Condition |
|---|---|
| 1 | 60fps scroll confirmed on desktop Chrome (Performance tab) |
| 2 | Star field verdict documented: either "60fps on mid-range Android" or "ENABLE_STAR_FIELD=false recommended, threshold documented" |
| 3 | API response times measured for all three routes; results logged |
| 4 | Production bundle reviewed; no anomalous sizes; Anthropic SDK confirmed absent from client bundle |

---

## Not in scope

- Vercel Edge caching (post-demo optimization)
- Redis / Upstash upgrade (post-demo)
- SEO, accessibility, or Lighthouse score targets
- Fixing performance issues that require architectural changes (those become separate issues/ADRs)
