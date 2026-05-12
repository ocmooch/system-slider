'use client'

import { useEffect, useRef, useState } from 'react'
import { useAppState, useAppDispatch } from '@/app/state/AppStateProvider'
import { useSliderScroll } from '@/app/hooks/useSliderScroll'
import { useImageLoader } from '@/app/hooks/useImageLoader'
import { useFactsQueue } from '@/app/hooks/useFactsQueue'
import { useFlipAnimation } from '@/app/hooks/useFlipAnimation'
import EntryCard from './EntryCard'
import SkeletonCard from './SkeletonCard'
import SliderChrome from './SliderChrome'
import AnchorMenu from './AnchorMenu'
import StarField from './StarField'
import {
  ENTRY_WIDTH, ENTRY_HEIGHT_PORTRAIT, ENTRY_STRIDE, ENTRY_STRIDE_PORTRAIT,
  SKELETON_MIN_DURATION, CROSSFADE_OUT_DURATION, CROSSFADE_IN_DURATION,
} from '@/app/constants'
import { useTuning } from '@/app/hooks/useTuning'

const HALF_ENTRY = ENTRY_WIDTH / 2   // 130
const HALF_ENTRY_HEIGHT_PORTRAIT = ENTRY_HEIGHT_PORTRAIT / 2  // 100
const ENTRY_GAP = ENTRY_STRIDE - ENTRY_WIDTH  // 64
const ENTRY_GAP_PORTRAIT = ENTRY_STRIDE_PORTRAIT - ENTRY_HEIGHT_PORTRAIT  // 40

export default function SliderView() {
  const { entries, spectrum, ui } = useAppState()
  const dispatch = useAppDispatch()
  const tuning = useTuning()
  const { transition } = ui

  const [portrait, setPortrait] = useState(false)
  useEffect(() => {
    const mql = window.matchMedia('(orientation: portrait)')
    setPortrait(mql.matches)
    const handler = (e: MediaQueryListEvent) => setPortrait(e.matches)
    mql.addEventListener('change', handler)
    return () => mql.removeEventListener('change', handler)
  }, [])

  const {
    snappedIndex,
    scrollIdle,
    trackRef,
    chromeThumbRef,
    chromeTrackRef,
    stageRef,
    stageHandlers,
    onThumbPointerDown,
    onTrackPointerDown,
    snapTo,
    scrollOffsetRef,
    refreshProximity,
  } = useSliderScroll({
    entryCount: entries.length,
    initialIndex: ui.activeIndex,
    portrait,
    onSnap: (index) => dispatch({ type: 'SET_ACTIVE_INDEX', index }),
  })

  // Facts visibility is derived: only when settled (no scroll movement, no transition).
  // Out-of-center cards never show facts; in-center cards always show once their facts have loaded.
  const factsVisible = scrollIdle && transition === 'idle'

  // renderSkeleton: true while skeleton cards should be in DOM
  const [renderSkeleton, setRenderSkeleton] = useState(transition === 'skeleton')
  const prevTransitionRef = useRef(transition)

  // Track skeleton rendering lifecycle + sort-settle proximity refresh
  useEffect(() => {
    const prev = prevTransitionRef.current
    prevTransitionRef.current = transition

    if (transition === 'skeleton') {
      setRenderSkeleton(true)
    } else if (prev === 'skeleton') {
      if (transition === 'fading-out') {
        // Keep skeleton in DOM until fade-out completes, then swap to real entries
        const t = setTimeout(() => setRenderSkeleton(false), CROSSFADE_OUT_DURATION + 16)
        return () => clearTimeout(t)
      } else {
        // Abrupt exit from skeleton (error path): swap immediately
        setRenderSkeleton(false)
      }
    } else if (prev === 'sorting' && transition === 'idle') {
      // FLIP settled: RAF was idle during animation, proximity values are stale — refresh once
      refreshProximity()
    }
  }, [transition, refreshProximity])

  useFlipAnimation({ trackRef, entries, transition, dispatch })

  // Initial-load: SliderView mounts into 'skeleton'; hold for min duration, then sequence to idle
  useEffect(() => {
    if (transition !== 'skeleton') return
    let active = true
    let t1: ReturnType<typeof setTimeout>,
        t2: ReturnType<typeof setTimeout>,
        t3: ReturnType<typeof setTimeout>,
        raf = 0

    t1 = setTimeout(() => {
      if (!active) return
      dispatch({ type: 'SET_TRANSITION', phase: 'fading-out' })
      // DOM swap is handled by prevTransition watcher; RAF defers fading-in past swap
      t2 = setTimeout(() => {
        if (!active) return
        raf = requestAnimationFrame(() => {
          if (!active) return
          dispatch({ type: 'SET_TRANSITION', phase: 'fading-in' })
          t3 = setTimeout(() => {
            if (active) dispatch({ type: 'SET_TRANSITION', phase: 'idle' })
          }, CROSSFADE_IN_DURATION + 16)
        })
      }, CROSSFADE_OUT_DURATION + 16)
    }, SKELETON_MIN_DURATION)

    return () => {
      active = false
      clearTimeout(t1); clearTimeout(t2); clearTimeout(t3)
      cancelAnimationFrame(raf)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useImageLoader({ snappedIndex, entries, system: spectrum.system, dispatch })
  useFactsQueue({
    snappedIndex,
    entries,
    system: spectrum.system,
    axis: spectrum.axis,
    framing: spectrum.framing,
    dispatch,
  })

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'var(--bg-deep)',
      overflow: 'hidden',
    }}>
      {/* Axis label */}
      {spectrum.axis && (
        <div style={{
          position: 'absolute',
          top: 20,
          left: 0,
          width: '100%',
          textAlign: 'center',
          fontSize: 11,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: 'var(--text-tertiary)',
          zIndex: 10,
          pointerEvents: 'none',
        }}>
          {spectrum.axis}
        </div>
      )}

      {/* System label */}
      {spectrum.system && (
        <div style={{
          position: 'absolute',
          top: 38,
          left: 0,
          width: '100%',
          textAlign: 'center',
          fontSize: 13,
          color: 'var(--text-dim)',
          zIndex: 10,
          pointerEvents: 'none',
        }}>
          {spectrum.system}
        </div>
      )}

      {/* Stage — the interactive scroll area */}
      <div
        ref={stageRef}
        style={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
          touchAction: 'none',
          cursor: 'grab',
        }}
        {...stageHandlers}
      >
        {/* Star field canvas — first child so DOM order places it behind the entry track */}
        {tuning.enableStarField && <StarField scrollOffsetRef={scrollOffsetRef} />}

        {/*
          Two-element centering approach:
          - Outer div: positions first entry's center at the stage center (no JS touches this)
          - Inner trackRef: JS writes translateX(-pos) (landscape) or translateY(-pos) (portrait) each frame
        */}
        <div style={{
          position: 'absolute',
          ...(portrait
            ? {
                top: `calc(50% - ${HALF_ENTRY_HEIGHT_PORTRAIT}px)`,
                left: '50%',
                transform: 'translateX(-50%)',
              }
            : {
                top: '50%',
                left: `calc(50% - ${HALF_ENTRY}px)`,
                transform: 'translateY(-50%)',
              }),
          pointerEvents: 'none',
        }}>
          <div
            ref={trackRef}
            data-transition={transition}
            style={{
              display: 'flex',
              flexDirection: portrait ? 'column' : 'row',
              gap: portrait ? ENTRY_GAP_PORTRAIT : ENTRY_GAP,
              alignItems: 'center',
              // transform written by useSliderScroll each frame: translate(X|Y)(-pos px)
            }}
          >
            {renderSkeleton
              ? entries.map((_, i) => <SkeletonCard key={`sk-${i}`} />)
              : entries.map((entry, i) => (
                  <EntryCard
                    key={entry.id}
                    entry={entry}
                    isActive={i === snappedIndex}
                    factsVisible={factsVisible}
                  />
                ))
            }
          </div>
        </div>
      </div>

      {/* Slider chrome */}
      <SliderChrome
        thumbRef={chromeThumbRef}
        trackRef={chromeTrackRef}
        onThumbPointerDown={onThumbPointerDown}
        onTrackPointerDown={onTrackPointerDown}
        portrait={portrait}
      />

      {/* Anchor menu */}
      <AnchorMenu
        onReturnToAnchor={() => snapTo(spectrum.anchorPosition - 1)}
      />

    </div>
  )
}
