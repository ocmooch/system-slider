# Pre-Build Declaration — Step 15: Mobile Testing Pass

## Session goal

Test the assembled Next.js application on real iOS Safari and Android Chrome devices. Identify and fix any mobile-specific issues with scroll feel, snap behavior, touch event handling, and viewport geometry. File any failures that can't be resolved in session as issues.

---

## Current state

All spike components complete (U1–U5, S1–S5, A1–A3). API integration deferred to Step 12 — app runs on mock responses. Mobile testing deferred from earlier steps by design; all scroll input (touch, drag, wheel) routes through the animation loop per ADR-002, which reduces the risk of input-specific bugs but doesn't guarantee correct behavior on all mobile environments.

---

## Test surface

- **iOS Safari** — latest release; real iPhone (simulator acceptable only if no device is available, but real device preferred for touch physics accuracy)
- **Android Chrome** — latest release; mid-range device preferred (not flagship — representative of real-world performance)

---

## Test protocol

Run each item on both devices. Mark as pass / fail / partial.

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

All 15 protocol items pass on at least one iOS device and at least one Android device.

Any item that fails: document with device model, OS version, browser version, and a description of the observed behavior. File as an issue or fix in session.

---

## Not in scope

- Star field performance — tested at Step 16
- Browser simulators / DevTools device emulation (acceptable for initial diagnosis only — not for exit condition sign-off)
- Tablet or landscape-only testing
- Accessibility audit
