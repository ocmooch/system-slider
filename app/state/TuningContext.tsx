'use client'

import { createContext, useContext, useReducer, type ReactNode } from 'react'
import {
  ENABLE_STAR_FIELD,
  STAR_COUNT, STAR_LAYER_SPEEDS, STAR_RADII, STAR_OPACITIES,
} from '@/app/constants'

// ── Exit condition types ───────────────────────────────────────────────────

export type ExitConditionResult = {
  id: string
  label: string
  passed: boolean | null   // null = not yet evaluated
  note?: string            // populated when passed = false
}

export type ExitConditionRegistry = Record<string, ExitConditionResult[]>

// ── Feel value types ───────────────────────────────────────────────────────

export type TuningValues = {
  // U6 — Star field (PoC; expand as Phase 7 Step 25 retrofit proceeds)
  enableStarField: boolean
  starCount: [number, number, number]
  starLayerSpeeds: [number, number, number]
  starRadii: [number, number, number]
  starOpacities: [number, number, number]
}

export const DEFAULT_TUNING: TuningValues = {
  enableStarField: ENABLE_STAR_FIELD,
  starCount:       [STAR_COUNT[0],        STAR_COUNT[1],        STAR_COUNT[2]],
  starLayerSpeeds: [STAR_LAYER_SPEEDS[0], STAR_LAYER_SPEEDS[1], STAR_LAYER_SPEEDS[2]],
  starRadii:       [STAR_RADII[0],        STAR_RADII[1],        STAR_RADII[2]],
  starOpacities:   [STAR_OPACITIES[0],    STAR_OPACITIES[1],    STAR_OPACITIES[2]],
}

// ── Combined state ─────────────────────────────────────────────────────────

type TuningState = {
  values: TuningValues
  exitConditions: ExitConditionRegistry
}

// ── Reducer ────────────────────────────────────────────────────────────────

type TuningAction =
  | { type: 'SET'; key: keyof TuningValues; value: TuningValues[keyof TuningValues] }
  | { type: 'RESET' }
  | { type: 'INIT_EXIT_CONDITIONS'; scope: string; conditions: ExitConditionResult[] }
  | { type: 'SET_EXIT_CONDITION'; scope: string; id: string; passed: boolean | null; note?: string }
  | { type: 'RESET_EXIT_CONDITIONS'; scope: string }

function tuningReducer(state: TuningState, action: TuningAction): TuningState {
  switch (action.type) {
    case 'SET':
      return { ...state, values: { ...state.values, [action.key]: action.value } }
    case 'RESET':
      return { ...state, values: DEFAULT_TUNING }
    case 'INIT_EXIT_CONDITIONS':
      // Bail out if already initialized with the same conditions reference so the
      // TuningPanel effect (which deps on ctx) doesn't re-fire after the first init.
      if (state.exitConditions[action.scope] === action.conditions) return state
      return { ...state, exitConditions: { ...state.exitConditions, [action.scope]: action.conditions } }
    case 'SET_EXIT_CONDITION': {
      const current = state.exitConditions[action.scope] ?? []
      const updated = current.map(c =>
        c.id === action.id
          ? { ...c, passed: action.passed, note: action.passed === false ? (action.note ?? c.note) : undefined }
          : c
      )
      return { ...state, exitConditions: { ...state.exitConditions, [action.scope]: updated } }
    }
    case 'RESET_EXIT_CONDITIONS': {
      const current = state.exitConditions[action.scope] ?? []
      const reset = current.map(c => ({ ...c, passed: null, note: undefined }))
      return { ...state, exitConditions: { ...state.exitConditions, [action.scope]: reset } }
    }
  }
}

// ── Context ────────────────────────────────────────────────────────────────

type TuningCtx = {
  values: TuningValues
  exitConditions: ExitConditionRegistry
  set: <K extends keyof TuningValues>(key: K, value: TuningValues[K]) => void
  reset: () => void
  initExitConditions: (scope: string, conditions: ExitConditionResult[]) => void
  setExitCondition: (scope: string, id: string, passed: boolean | null, note?: string) => void
  resetExitConditions: (scope: string) => void
}

const TuningContext = createContext<TuningCtx | null>(null)

export function TuningProvider({
  children,
  initialExitConditions = {},
}: {
  children: ReactNode
  initialExitConditions?: ExitConditionRegistry
}) {
  const [state, dispatch] = useReducer(tuningReducer, {
    values: DEFAULT_TUNING,
    exitConditions: initialExitConditions,
  })

  function set<K extends keyof TuningValues>(key: K, value: TuningValues[K]) {
    dispatch({ type: 'SET', key, value: value as TuningValues[keyof TuningValues] })
  }

  function reset() { dispatch({ type: 'RESET' }) }

  function initExitConditions(scope: string, conditions: ExitConditionResult[]) {
    dispatch({ type: 'INIT_EXIT_CONDITIONS', scope, conditions })
  }

  function setExitCondition(scope: string, id: string, passed: boolean | null, note?: string) {
    dispatch({ type: 'SET_EXIT_CONDITION', scope, id, passed, note })
  }

  function resetExitConditions(scope: string) {
    dispatch({ type: 'RESET_EXIT_CONDITIONS', scope })
  }

  return (
    <TuningContext.Provider value={{ values: state.values, exitConditions: state.exitConditions, set, reset, initExitConditions, setExitCondition, resetExitConditions }}>
      {children}
    </TuningContext.Provider>
  )
}

export function useTuningContext() {
  return useContext(TuningContext)
}
