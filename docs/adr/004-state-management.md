# 004 — State management: useReducer + useContext before Zustand

Date: —
Status: accepted
Applies to: S2

## Context

The app requires shared state across multiple components. Native React (`useReducer` + `useContext`) and Zustand were both viable options. Zustand offers ergonomic advantages but adds a dependency.

## Decision

Use native `useReducer` + `useContext`, wrapped behind a `useAppState` hook. No component calls `useContext` directly. The hook interface is the contract: `const { state, dispatch } = useAppState()`. If native state management becomes unwieldy, swap Zustand in behind the existing hook interface.

## Consequences

Zero added dependencies for state management at project start. The adapter boundary (the hook, per ADR 001) isolates the implementation — a Zustand migration requires changes in one file only. The constraint is the hook interface: all consumers must go through it.
