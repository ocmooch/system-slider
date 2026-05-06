'use client'

import { useEffect, useRef, type Dispatch } from 'react'
import { PRELOAD_WINDOW } from '@/app/constants'
import { fetchEntryImage } from '@/lib/images/fetchEntryImage'
import type { AppEntry, Action } from '@/app/state/types'

interface Options {
  snappedIndex: number
  entries: AppEntry[]
  system: string
  dispatch: Dispatch<Action>
}

export function useImageLoader({ snappedIndex, entries, system, dispatch }: Options) {
  const entriesRef = useRef(entries)
  entriesRef.current = entries

  const inFlight = useRef<Set<string>>(new Set())

  const prevSystem = useRef(system)
  if (system !== prevSystem.current) {
    inFlight.current.clear()
    prevSystem.current = system
  }

  useEffect(() => {
    const currentEntries = entriesRef.current
    if (currentEntries.length === 0) return

    const start = Math.max(0, snappedIndex - PRELOAD_WINDOW)
    const end = Math.min(currentEntries.length - 1, snappedIndex + PRELOAD_WINDOW)

    for (let i = start; i <= end; i++) {
      const entry = currentEntries[i]
      if (!entry) continue
      if (entry.imageState !== 'idle') continue
      if (inFlight.current.has(entry.id)) continue

      inFlight.current.add(entry.id)
      dispatch({ type: 'SET_ENTRY_IMAGE', id: entry.id, url: null, state: 'loading' })

      fetchEntryImage(entry.search_term).then(({ url }) => {
        dispatch({
          type: 'SET_ENTRY_IMAGE',
          id: entry.id,
          url,
          state: url ? 'loaded' : 'error',
        })
        inFlight.current.delete(entry.id)
      })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snappedIndex, system, dispatch])
}
