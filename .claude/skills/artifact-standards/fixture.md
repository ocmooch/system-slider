# Fixture Data

Full 15-entry pool. All spike artifacts draw from this pool, sliced to the current array size. Anchor is assigned dynamically by the tester via the anchor position stepper — not hardcoded in the pool.

```javascript
const ALL_ENTRIES = [
  { id: "entry-01", label: "Dust Mote",      position: 1,  emoji: "🌫️" },
  { id: "entry-02", label: "Snowflake",       position: 2,  emoji: "❄️" },
  { id: "entry-03", label: "Pebble",          position: 3,  emoji: "🪨" },
  { id: "entry-04", label: "Acorn",           position: 4,  emoji: "🌰" },
  { id: "entry-05", label: "Sparrow",         position: 5,  emoji: "🐦" },
  { id: "entry-06", label: "Fox",             position: 6,  emoji: "🦊" },
  { id: "entry-07", label: "Wolf",            position: 7,  emoji: "🐺" },
  { id: "entry-08", label: "Horse",           position: 8,  emoji: "🐴" },
  { id: "entry-09", label: "Bison",           position: 9,  emoji: "🦬" },
  { id: "entry-10", label: "Bear",            position: 10, emoji: "🐻" },
  { id: "entry-11", label: "Elephant",        position: 11, emoji: "🐘" },
  { id: "entry-12", label: "Orca",            position: 12, emoji: "🐋" },
  { id: "entry-13", label: "T-Rex",           position: 13, emoji: "🦖" },
  { id: "entry-14", label: "Brachiosaurus",   position: 14, emoji: "🦕" },
  { id: "entry-15", label: "Blue Whale",      position: 15, emoji: "🐳" },
];
```

**At runtime:** slice to `fixtureSize`, reassign `position` values 1–N, assign `anchor: true` to the entry at index `Math.min(anchorTarget, fixtureSize) - 1`.

---

## Boundary Test Cases

Exercise these via fixture controls:

- 3-entry, anchor at 1 — minimum array, extreme start
- 3-entry, anchor at 3 — minimum array, extreme end
- 15-entry, anchor at 1 — full array, extreme start
- 15-entry, anchor at 15 — full array, extreme end
- 15-entry, anchor at 8 — full array, center (default)
- Mid-size arrays (7–10) with off-center anchors
