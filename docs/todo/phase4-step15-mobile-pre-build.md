# Pre-Build Declaration — Step 15: Mobile Testing Pass

## Session goal

Pre-assembly mobile diagnostic: test each spike artifact (mds-assembly, u4-input-flow, u5-menu-anchor) in DevTools device emulation before the Next.js app is assembled. Surface and fix mobile-specific issues with scroll feel, snap behavior, touch event handling, and viewport geometry while the components are still isolated. Items that require full app context (e.g. keyboard-obscuring-input) are noted as deferred to post-assembly.

Session runs in two phases:

**Phase 1 — DevTools diagnostic pass (this session):** Chrome DevTools device emulation (iPhone 14 Pro + Pixel 7 profiles). Test each artifact against its relevant protocol items. Fix issues found. Deferred items noted explicitly.

**Phase 2 — Real-device sign-off (post-assembly):** iOS Safari (real iPhone) and Android Chrome (mid-range device). Runs the full 15-item protocol against the assembled Next.js app. Exit condition sign-off requires Phase 2.

File any failures that can't be resolved in session as issues.

---

## Current state

All spike components complete (U1–U5, S1–S5, A1–A3). API integration deferred to Step 12 — app runs on mock responses. Mobile testing deferred from earlier steps by design; all scroll input (touch, drag, wheel) routes through the animation loop per ADR-002, which reduces the risk of input-specific bugs but doesn't guarantee correct behavior on all mobile environments.

---

## Test surface

**Phase 1 (DevTools):**
- Chrome DevTools → iPhone 14 Pro (390×844, touch enabled, UA spoofed)
- Chrome DevTools → Pixel 7 (412×915, touch enabled, UA spoofed)

**Phase 2 (real device — required for exit condition):**
- iOS Safari — latest release; real iPhone preferred for touch physics accuracy
- Android Chrome — latest release; mid-range device preferred (not flagship)

---

## Test protocol

Run each item on both DevTools profiles (Phase 1), then both real devices (Phase 2). Mark as pass / fail / partial.

### Scroll feel

| # | Test | Expected |
|---|---|---|
| 1 | Touch-drag and release | Momentum deceleration; snap-to-center on release |
| 2 | Short flick | Snap resolves to nearest card; does not overshoot multiple cards |
| 3 | Slow drag | No jitter; scale-by-proximity updates continuously (not only at snap) |
| 4 | Scroll to first/last entry | Bounds correct; no cutoff; scroll does not continue past end |

### Chrome sync

| # | Test | Expected |
|---|---|---|
| 5 | Touch-drag the slider chrome | Thumb and scroll position move together in real time; snap on release |
| 6 | Tap the chrome track | Scroll jumps to tapped position; snap resolves |
| 7 | Rapid scroll then chrome drag | Chrome thumb catches up smoothly; no desync |

### Facts panel

| # | Test | Expected |
|---|---|---|
| 8 | Tap the active entry card | Facts panel opens; image scales down (300ms transition) |
| 9 | Tap a non-active card while facts open | Facts close; card navigates and snaps |
| 10 | Scroll away from active card while facts open | Facts panel closes automatically |

### Input flow

| # | Test | Expected |
|---|---|---|
| 11 | Focus the concept input field | Software keyboard appears; input field remains visible (not obscured) |
| 12 | Submit a clean concept | Direct-to-building path; no confirmation screen |
| 13 | Submit a corrected concept | "Did you mean X?" gate appears; accepts or rejects correctly |

### Menu

| # | Test | Expected |
|---|---|---|
| 14 | Tap anchor thumbnail to open menu | Menu opens with correct transition (200ms); backdrop appears |
| 15 | Navigate framing history drawer | Drawer slides; back button returns to action list; swipe does not conflict with body scroll |

---

## Known risks

**iOS Safari — bounce scroll:** iOS applies a rubber-band overscroll behavior. Monitor for cases where iOS bounce interferes with snap resolution. Fix if observed: `overscroll-behavior: none` on the scroll container; or adjust bounds logic.

**Android Chrome — dynamic address bar:** The browser address bar shrinks and grows as the user scrolls, changing `100vh`. Test with bar in both states. Fix if observed: use `dvh` units or listen for `visualViewport` resize.

**Orientation switching:** U1 spike deferred orientation switching to app assembly. Confirm that rotating the device does not leave scroll position in a broken state.

**Tap vs drag threshold (8px):** The 8px threshold was tuned on desktop; confirm it feels correct on mobile touch (touch events have natural jitter). Adjust if taps are being misread as drags.

---

## Exit condition

**Phase 1 (DevTools diagnostic — this session):** All testable protocol items evaluated on both DevTools profiles across mds-assembly, u4-input-flow, and u5-menu-anchor. Issues found and fixed (or filed). Deferred items listed explicitly with reason.

**Phase 2 (real-device sign-off — post-assembly, required for step completion):** All 15 protocol items pass on at least one real iOS device and at least one real Android device against the assembled Next.js app.

Any item that fails: document with artifact, device profile, and a description of the observed behavior. Fix in session or file as an issue.

---

## Not in scope

- Star field performance — tested at Step 16
- DevTools device emulation as exit condition sign-off (valid for Phase 1 diagnostic only)
- Tablet or landscape-only testing
- Accessibility audit

---

## Diagnostic Results — Phase 1

**Session:** DevTools emulation (iPhone 14 Pro 390×844, Pixel 7 412×915)

### Issues found

| # | Test | Result | Root cause |
|---|---|---|---|
| 1–4 | Scroll feel | Fail | `onPointerMove` reads `clientX` only; portrait vertical swipe produces zero delta — drag never commits |
| 5 | Chrome thumb drag | Fail | Chrome drag uses only `mousedown`/`mousemove`/`mouseup` — no touch events |
| 6 | Chrome track tap | Fail | Same — touch events absent |
| 7 | Chrome sync (rapid scroll) | Fail (blocked by #1) | — |
| 8–10 | Facts panel | Fail (blocked by #1) | — |
| 11–15 | Input flow / menu | Deferred | Requires full app context; not in mds-assembly scope |

**Layout incompatibility (blocker):** The entire layout is hardcoded horizontal — entries side-by-side, chrome at bottom. Incompatible with portrait design (vertical entries, right-edge chrome).

### Fixes applied (in this session)

- Responsive CSS: `@media (orientation: portrait)` adds vertical track, right-edge chrome, full-width cards
- Orientation-aware JS: `S.portrait` flag; `activeStride()` selects H or V constant; render uses `translateY` in portrait
- Pointer handlers generalized to `coord` (X or Y per orientation)
- Chrome touch events added: thumb touchstart + merged touchmove/touchend
- `dvh` height override (Android address bar)
- `overscroll-behavior: none` (iOS bounce)
- `touch-action: none` on `#stage` (browser pan suppression)

### Remaining for Phase 2 (real device)

- Real-device sign-off on all 15 protocol items
- Tap vs drag threshold (8px) — confirm on real touch hardware
- Orientation rotation test — confirm scroll state survives device rotate
- iOS Safari bounce — verify `overscroll-behavior: none` sufficient
