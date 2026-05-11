'use client'

import { useEffect, useState } from 'react'
import { useAppState, useAppDispatch } from '@/app/state/AppStateProvider'
import { useSliderScroll } from '@/app/hooks/useSliderScroll'
import { useImageLoader } from '@/app/hooks/useImageLoader'
import { useFactsQueue } from '@/app/hooks/useFactsQueue'
import EntryCard from './EntryCard'
import SliderChrome from './SliderChrome'
import AnchorMenu from './AnchorMenu'
import StarField from './StarField'
import { ENTRY_WIDTH, ENTRY_STRIDE } from '@/app/constants'
import { useTuning } from '@/app/hooks/useTuning'

const HALF_ENTRY = ENTRY_WIDTH / 2   // 130
const ENTRY_GAP = ENTRY_STRIDE - ENTRY_WIDTH  // 64

export default function SliderView() {
  const { entries, spectrum, ui } = useAppState()
  const dispatch = useAppDispatch()
  const tuning = useTuning()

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
    trackRef,
    chromeThumbRef,
    chromeTrackRef,
    stageRef,
    stageHandlers,
    onThumbPointerDown,
    onTrackPointerDown,
    snapTo,
    scrollOffsetRef,
  } = useSliderScroll({
    entryCount: entries.length,
    initialIndex: ui.activeIndex,
    portrait,
    onSnap: (index) => dispatch({ type: 'SET_ACTIVE_INDEX', index }),
    onActiveTap: () => dispatch({ type: 'SET_FACTS_VISIBLE', visible: !ui.factsVisible }),
  })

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
          - Inner trackRef: JS writes translateX(-pos) each frame to scroll entries
        */}
        <div style={{
          position: 'absolute',
          top: '50%',
          left: `calc(50% - ${HALF_ENTRY}px)`,
          transform: 'translateY(-50%)',
          pointerEvents: 'none',
        }}>
          <div
            ref={trackRef}
            style={{
              display: 'flex',
              gap: ENTRY_GAP,
              alignItems: 'center',
              // transform written by useSliderScroll each frame: translateX(-pos px)
            }}
          >
            {entries.map((entry, i) => (
              <EntryCard
                key={entry.id}
                entry={entry}
                distanceFromCenter={i - snappedIndex}
                isActive={i === snappedIndex}
                factsVisible={ui.factsVisible}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Slider chrome */}
      <SliderChrome
        thumbRef={chromeThumbRef}
        trackRef={chromeTrackRef}
        onThumbPointerDown={onThumbPointerDown}
        onTrackPointerDown={onTrackPointerDown}
      />

      {/* Anchor menu */}
      <AnchorMenu
        onReturnToAnchor={() => snapTo(spectrum.anchorPosition - 1)}
      />

      {/* Tap-to-toggle facts hint (shown briefly after first facts load) */}
      {snappedIndex === ui.activeIndex && entries[snappedIndex]?.facts && !ui.factsVisible && (
        <div style={{
          position: 'absolute',
          bottom: 72,
          left: 0,
          width: '100%',
          textAlign: 'center',
          fontSize: 11,
          color: 'var(--text-dim)',
          pointerEvents: 'none',
        }}>
          tap to read
        </div>
      )}
    </div>
  )
}
