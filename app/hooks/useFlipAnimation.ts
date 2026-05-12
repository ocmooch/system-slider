'use client'

import { useLayoutEffect, useRef, type Dispatch } from 'react'
import type { AppEntry, UIState, Action } from '@/app/state/types'
import { SHUFFLE_DURATION, SHUFFLE_STAGGER } from '@/app/constants'

interface Options {
  trackRef: React.RefObject<HTMLDivElement | null>
  entries: AppEntry[]
  transition: UIState['transition']
  dispatch: Dispatch<Action>
}

export function useFlipAnimation({ trackRef, entries, transition, dispatch }: Options) {
  const firstRectsRef = useRef<Record<string, DOMRect>>({})
  const prevTransitionRef = useRef<UIState['transition']>('idle')
  // Set true when snapshot taken; consumed by the entries-change effect
  const readyToPlayRef = useRef(false)

  // Effect 1: snapshot rects when entering 'sorting' (transition dep only)
  useLayoutEffect(() => {
    const prev = prevTransitionRef.current
    prevTransitionRef.current = transition

    if (transition === 'sorting' && prev !== 'sorting') {
      const track = trackRef.current
      if (!track) return
      const rects: Record<string, DOMRect> = {}
      Array.from(track.children).forEach(el => {
        const id = (el as HTMLElement).dataset.id
        if (id) rects[id] = el.getBoundingClientRect()
      })
      firstRectsRef.current = rects
      readyToPlayRef.current = true
    } else if (transition !== 'sorting') {
      firstRectsRef.current = {}
      readyToPlayRef.current = false
    }
  }, [transition, trackRef])

  // Effect 2: FLIP play — fires when entries order changes; gated by readyToPlay flag
  useLayoutEffect(() => {
    if (!readyToPlayRef.current) return
    if (transition !== 'sorting') return
    readyToPlayRef.current = false

    const track = trackRef.current
    if (!track) return
    const first = firstRectsRef.current
    if (Object.keys(first).length === 0) return

    const cards = Array.from(track.children) as HTMLElement[]

    // Last: snapshot rects in new DOM order
    const last: Record<string, DOMRect> = {}
    cards.forEach(el => {
      const id = el.dataset.id
      if (id) last[id] = el.getBoundingClientRect()
    })

    // Apply INVERT: set --flip-dx to the negative of the card's travel distance
    const moving: HTMLElement[] = []
    cards.forEach(el => {
      const id = el.dataset.id
      if (!id || !first[id] || !last[id]) return
      const dx = first[id].left - last[id].left
      el.style.setProperty('--flip-dx', `${dx}px`)
      if (Math.abs(dx) > 0.5) moving.push(el)
    })

    if (moving.length === 0) {
      cards.forEach(el => el.style.removeProperty('--flip-dx'))
      dispatch({ type: 'SET_TRANSITION', phase: 'idle' })
      return
    }

    // Force reflow to commit inverted positions before transition is enabled
    void track.offsetHeight

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) {
      cards.forEach(el => {
        el.classList.remove('flip-active')
        el.style.transitionDelay = ''
        el.style.removeProperty('--flip-dx')
      })
      dispatch({ type: 'SET_TRANSITION', phase: 'idle' })
      return
    }

    let settled = false
    let settleTimer: ReturnType<typeof setTimeout> | null = null
    let raf = 0
    let resolved = 0
    const total = moving.length

    function settle() {
      if (settled) return
      settled = true
      if (settleTimer) { clearTimeout(settleTimer); settleTimer = null }
      cards.forEach(el => {
        el.removeEventListener('transitionend', onCardEnd)
        el.classList.remove('flip-active')
        el.style.transitionDelay = ''
        el.style.removeProperty('--flip-dx')
      })
      dispatch({ type: 'SET_TRANSITION', phase: 'idle' })
    }

    function onCardEnd(e: Event) {
      const te = e as TransitionEvent
      if (te.propertyName !== '--flip-dx') return
      const el = te.currentTarget as HTMLElement
      el.removeEventListener('transitionend', onCardEnd)
      resolved++
      if (resolved >= total) settle()
    }

    raf = requestAnimationFrame(() => {
      if (settled) return
      cards.forEach((el, i) => {
        el.style.transitionDelay = `${i * SHUFFLE_STAGGER}ms`
        el.classList.add('flip-active')
      })
      moving.forEach(el => el.addEventListener('transitionend', onCardEnd))
      // PLAY: write 0px → cards animate from invert position to natural layout
      cards.forEach(el => el.style.setProperty('--flip-dx', '0px'))

      const maxMs = SHUFFLE_DURATION + (cards.length - 1) * SHUFFLE_STAGGER + 200
      settleTimer = setTimeout(settle, maxMs)
    })

    return () => {
      settled = true
      cancelAnimationFrame(raf)
      if (settleTimer) clearTimeout(settleTimer)
      cards.forEach(el => {
        el.removeEventListener('transitionend', onCardEnd)
        el.classList.remove('flip-active')
        el.style.transitionDelay = ''
        el.style.removeProperty('--flip-dx')
      })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries])
}
