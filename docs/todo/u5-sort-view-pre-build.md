# Pre-Build Declaration — U5 Sort View Spike

## Session goal

Validate the sort view interaction design in the AnchorMenu before accepting the app implementation as the final form. The code is built — this spike confirms whether the visual treatment feels right in isolation and resolves the one open design question: how the axis-area communicates when a non-default sort is active.

---

## Current state

Sort feature is fully implemented in the app:
- `SortOption` type, `APPLY_SORT` / `CLEAR_SORT` reducer actions, `spectrum.activeSort` state
- AnchorMenu sort view: default order + 3 curated options, active option marked, back button
- Mock responses carry populated `sort_options` for bicycle, observable universe, democracy

The one item not yet designed: the axis-area indicator. When `spectrum.activeSort` is set, the slider view should communicate which sort dimension is active (currently the axis label still reads the original axis, which becomes misleading). The spike should propose and evaluate a visual treatment for this.

---

## In scope

- Sort view layout in AnchorMenu: label + description per option, active checkmark, default order reset
- Tap-to-apply interaction: immediate, menu closes, entries reorder
- Actions list: "Sort entries" item with active sort sub-label
- **Axis-area indicator:** visual treatment for when a sort is active vs. the default axis — the key open question for this spike
- Feel of sort view relative to reframe view (should read as a different class of action)

## Not in scope

- Live API sort_options (use mock data only)
- Transition animation between entry positions on sort apply (scroll engine concern)
- Mobile/portrait layout (defer to Step 15 mobile pass)
- Spike artifact as exit condition — app browser test is the primary verification

---

## Artifact

**Spike ID:** `u5-sort-view`

Self-contained HTML page using shared scaffold styles. Needs:
- AnchorMenu rendered at `actions` view with Sort entries button
- Sort view with mock bicycle sort options (3 options + default order)
- Axis-area mock: a label zone above the entry track showing the active sort label when a sort is applied — try at least two visual treatments (e.g. badge vs. label replacement)
- Click handlers that log the dispatched action and toggle active state for evaluation

---

## Exit conditions

1. All four menu states navigate correctly: `actions` → `sort` → apply → back to `actions`
2. Active sort is visibly indicated in both the sort view (checkmark) and the actions list (sub-label)
3. Axis-area indicator treatment is evaluated: one approach is selected as the preferred implementation
4. Sort view is visually distinct from the reframe view — selecting a sort option reads as an immediate toggle, not a loading action
5. "Default order" option clearly communicates that it restores the axis-based ordering
6. Developer sign-off: confirm the sort view layout and axis indicator can be carried to the app as-is, or note specific changes to apply
