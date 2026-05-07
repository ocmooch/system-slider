# Pre-Build Declaration — U5: Sort View

## Spike

**Goal:** Evaluate the sort view interaction design in AnchorMenu and implement the axis-area indicator (Treatment B — label replacement) for when a non-default sort is active.

**Hardcoded input:** Mock bicycle spectrum — axis "mechanical complexity", system "human-powered vehicles", 5 entries (Kick Scooter, Penny-Farthing, Bicycle [anchor at pos 3], Recumbent Bicycle, Velomobile), 3 curated sort options. Fixture pool data.

**Exit condition:** All four sort states navigate correctly (actions → sort → apply → back to actions). Active sort is indicated in both sort view (checkmark ✓) and actions list (sub-label). Axis-area Treatment B (label replacement with ↕ prefix) is observed in context and either confirmed or revised. Developer sign-off confirms sort view layout and axis indicator can be applied to the app as-is, or notes specific changes.

---

## Dependencies

- [x] U5 menu & anchor — spike complete
- [x] S2 state management (APPLY_SORT / CLEAR_SORT, SortOption type) — built
- [x] ADR-013 (sort option entry order encoding) — accepted

---

## Scope

### In scope

- Sort view layout: section label, Default order row, 3 curated option rows, Back button
- Active sort indication: checkmark in sort view, sub-label in actions list
- Default order reset: disabled when no sort active; enabled + clickable when sort is active
- Axis-area Treatment B: label replacement (`↕ SORT LABEL` replaces axis text; color shifts text-tertiary → text-secondary when sort active)
- Visual distinctiveness vs. reframe view: sort reads as immediate toggle, not a loading action
- Mock entry track: reorders on APPLY_SORT / CLEAR_SORT to confirm the mechanism registers

### Out of scope

| Excluded | Reason |
|---|---|
| Treatment A (badge) | Design decision made upfront — Treatment B selected |
| Live API sort_options | Mock data only |
| Entry position transition animation | Scroll engine concern; deferred |
| Portrait / mobile layout | Step 15 mobile pass |
| Other menu views (reframe, history, facts) | Previously spiked and built; shown as dimmed in actions list for context |

---

## Key implementation calls

- **Treatment B selected before spike** — Label replacement chosen over badge (additive); confirmed by user before code written. Axis slot shows `↕ [SORT LABEL]` in text-secondary while sort is active; reverts to axis text in text-tertiary on CLEAR_SORT.
- **APPLY_SORT closes the menu** — Per spec: "Selecting an option dispatches APPLY_SORT and closes the menu." Current app code omits the close; spike implements correct behavior and flags this as a fix needed.
- **CLEAR_SORT also closes the menu** — "Default order" applies the same close-on-select pattern for consistency.
- **SortOption.entry_order drives entry reorder** — Entries reordered by ID sequence per ADR-013; no animation, just DOM reorder (animation is scroll engine concern).

---

## Feel values

Not feel-dependent — no new feel values. No tuning panel required.

---

## Boundary conditions to test

| Condition | How to test |
|---|---|
| No sort active | Open menu → sort view → Default order has ✓, is disabled |
| Sort applied | Apply any option → menu closes, axis area changes, actions list shows sub-label |
| Sort cleared | Open menu → sort view → Default order is clickable → click → axis reverts |
| Sort changed | Apply option A, reopen, apply option B → checkmark moves, axis label updates |

---

## Provisional adapter contract

**Consumes:** `spectrum.sortOptions: SortOption[]`, `spectrum.activeSort: SortOption | null`, `spectrum.axis: string`

**Exposes:** Axis-area visual treatment (Treatment B implementation) — `spectrum.activeSort` drives axis label content and color in SliderView. No new props or hooks.

---

## Open questions and risks

- **Does the axis label slot accommodate the ↕ prefix cleanly?** — The spike will reveal this in context. If the sort label is long, it may wrap or crowd the space. Evaluate with the longest option ("By Mechanical Complexity").
