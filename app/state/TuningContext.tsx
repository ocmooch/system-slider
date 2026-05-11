'use client'

import { createContext, useContext, useReducer, type ReactNode } from 'react'
import {
  ENABLE_STAR_FIELD,
  STAR_COUNT, STAR_LAYER_SPEEDS, STAR_RADII, STAR_OPACITIES,
} from '@/app/constants'

// ── Shape ──────────────────────────────────────────────────────────────────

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
  starCount:       [STAR_COUNT[0],       STAR_COUNT[1],       STAR_COUNT[2]],
  starLayerSpeeds: [STAR_LAYER_SPEEDS[0], STAR_LAYER_SPEEDS[1], STAR_LAYER_SPEEDS[2]],
  starRadii:       [STAR_RADII[0],       STAR_RADII[1],       STAR_RADII[2]],
  starOpacities:   [STAR_OPACITIES[0],   STAR_OPACITIES[1],   STAR_OPACITIES[2]],
}

// ── Reducer ────────────────────────────────────────────────────────────────

type TuningAction =
  | { type: 'SET'; key: keyof TuningValues; value: TuningValues[keyof TuningValues] }
  | { type: 'RESET' }

function tuningReducer(state: TuningValues, action: TuningAction): TuningValues {
  switch (action.type) {
    case 'SET':   return { ...state, [action.key]: action.value }
    case 'RESET': return DEFAULT_TUNING
  }
}

// ── Context ────────────────────────────────────────────────────────────────

type TuningCtx = {
  values: TuningValues
  set: <K extends keyof TuningValues>(key: K, value: TuningValues[K]) => void
  reset: () => void
}

const TuningContext = createContext<TuningCtx | null>(null)

export function TuningProvider({ children }: { children: ReactNode }) {
  const [values, dispatch] = useReducer(tuningReducer, DEFAULT_TUNING)

  function set<K extends keyof TuningValues>(key: K, value: TuningValues[K]) {
    dispatch({ type: 'SET', key, value: value as TuningValues[keyof TuningValues] })
  }

  function reset() { dispatch({ type: 'RESET' }) }

  return (
    <TuningContext.Provider value={{ values, set, reset }}>
      {children}
    </TuningContext.Provider>
  )
}

export function useTuningContext() {
  return useContext(TuningContext)
}
