'use client'

import { useEffect, useRef, type Dispatch } from 'react'
import { FACTS_DEBOUNCE_MS, FACTS_BATCH_SIZE, PRELOAD_WINDOW } from '@/app/constants'
import type { AppEntry, Action } from '@/app/state/types'

interface Options {
  snappedIndex: number
  entries: AppEntry[]
  system: string
  axis: string
  framing: string | null
  dispatch: Dispatch<Action>
}

export function useFactsQueue({ snappedIndex, entries, system, axis, framing, dispatch }: Options) {
  // Always-current entries ref so debounce callback reads latest state
  const entriesRef = useRef(entries)
  entriesRef.current = entries

  const inFlight = useRef<Set<string>>(new Set())
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Clear in-flight tracking when a new spectrum loads (system changes)
  const prevSystem = useRef(system)
  if (system !== prevSystem.current) {
    inFlight.current.clear()
    prevSystem.current = system
  }

  useEffect(() => {
    if (!system || entries.length === 0) return

    if (debounceTimer.current) clearTimeout(debounceTimer.current)

    debounceTimer.current = setTimeout(async () => {
      const currentEntries = entriesRef.current

      // Build candidate list: active entry first (priority), then neighbors
      const candidates: AppEntry[] = []
      const active = currentEntries[snappedIndex]
      if (active && active.factsState === 'idle' && !inFlight.current.has(active.id)) {
        candidates.push(active)
      }

      for (let d = 1; d <= PRELOAD_WINDOW; d++) {
        for (const idx of [snappedIndex - d, snappedIndex + d]) {
          if (idx < 0 || idx >= currentEntries.length) continue
          const e = currentEntries[idx]
          if (e.factsState === 'idle' && !inFlight.current.has(e.id)) {
            candidates.push(e)
          }
        }
      }

      if (candidates.length === 0) return

      const batch = candidates.slice(0, FACTS_BATCH_SIZE)

      // Mark in-flight and dispatch loading state
      batch.forEach(e => {
        inFlight.current.add(e.id)
        dispatch({ type: 'SET_ENTRY_FACTS_LOADING', id: e.id })
      })

      try {
        const res = await fetch('/api/facts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            entries: batch.map(e => ({ id: e.id, label: e.label, position: e.position })),
            system,
            axis,
            ...(framing ? { framing } : {}),
          }),
        })

        if (res.ok) {
          const data: { results: Array<{ id: string; facts: string }> } = await res.json()
          data.results.forEach(r => {
            dispatch({ type: 'SET_ENTRY_FACTS', id: r.id, facts: r.facts })
          })
        }
      } finally {
        batch.forEach(e => inFlight.current.delete(e.id))
      }
    }, FACTS_DEBOUNCE_MS)

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snappedIndex, system, axis, framing, dispatch])
}
