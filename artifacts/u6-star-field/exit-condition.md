# Exit Condition — U6: Star Field Canvas

> Evaluated 2026-05-08

---

| # | Condition | Status |
|---|---|---|
| 1 | Stars render across all `STAR_LAYERS` depth layers with distinct visual character (size, brightness) | Met |
| 2 | Each layer moves at a visibly different rate — foreground layers faster than background | Met |
| 3 | The overall effect reads as travel through space, not as a list being scrolled | Met |
| 4 | Setting `ENABLE_STAR_FIELD = false` produces a clean dark background with no canvas element and no RAF activity | Met |

**All exit conditions met.** Proceed to integration.

---

## Notes

- Confirmed feel values differ meaningfully from starting defaults — see `post-build.md`
- z-index stacking call: `z-index: -1` on canvas renders it below the parent element's background fill, making stars invisible. Canvas must be positioned via DOM order (first child of stage), not `z-index: -1`. This carries forward to integration.
