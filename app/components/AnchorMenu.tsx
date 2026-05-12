'use client'

import { useState } from 'react'
import { useAppState, useAppDispatch } from '@/app/state/AppStateProvider'
import type { AppEntry, SpectrumState } from '@/app/state/types'
import type { SpectrumResponse, SortOption } from '@/lib/spectrum/types'
import {
  MENU_OPEN_DURATION, MENU_BACKDROP_OPACITY,
  CROSSFADE_OUT_DURATION, CROSSFADE_IN_DURATION, SKELETON_MIN_DURATION,
} from '@/app/constants'

interface Props {
  onReturnToAnchor: () => void
}

export default function AnchorMenu({ onReturnToAnchor }: Props) {
  const { entries, spectrum, framingHistory, ui, input } = useAppState()
  const dispatch = useAppDispatch()
  const [reframeText, setReframeText] = useState('')
  const [reframeBuilding, setReframeBuilding] = useState(false)
  const [reframeError, setReframeError] = useState<string | null>(null)

  const anchorEntry = entries.find(e => e.is_anchor)
  if (!anchorEntry || entries.length === 0) return null

  const { menuOpen, menuView, factsVisible, transition } = ui
  const isTransitioning = transition !== 'idle'

  function openMenu() { dispatch({ type: 'SET_MENU_OPEN', open: true }) }
  function closeMenu() {
    dispatch({ type: 'SET_MENU_OPEN', open: false })
    setReframeText('')
    setReframeError(null)
  }

  async function handleReframe() {
    const framing = reframeText.trim()
    if (!framing || reframeBuilding || isTransitioning) return
    setReframeBuilding(true)
    setReframeError(null)
    closeMenu()

    // Phase 1: fade out current entries
    dispatch({ type: 'SET_TRANSITION', phase: 'fading-out' })

    // Wait for fade-out to complete, then switch to skeleton
    await new Promise<void>(resolve => setTimeout(resolve, CROSSFADE_OUT_DURATION + 16))
    dispatch({ type: 'SET_TRANSITION', phase: 'skeleton' })

    try {
      const [res] = await Promise.all([
        fetch('/api/spectrum', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ concept: input.corrected, framing }),
        }),
        new Promise(resolve => setTimeout(resolve, SKELETON_MIN_DURATION)),
      ])

      if (!res.ok) throw new Error()

      const data: SpectrumResponse = await res.json()

      const spectrumState: SpectrumState = {
        system: data.system,
        axis: data.axis,
        anchorPosition: data.anchor_position,
        isExtreme: data.is_extreme,
        framing,
        reframeSuggestions: data.reframe_suggestions,
        sortOptions: data.sort_options,
        activeSort: null,
      }

      const newEntries: AppEntry[] = data.entries.map(e => ({
        ...e,
        imageUrl: null,
        imageState: 'idle' as const,
        factsState: e.facts ? 'loaded' as const : 'idle' as const,
      }))

      dispatch({ type: 'ADD_FRAMING', framing })
      dispatch({ type: 'SET_SPECTRUM', spectrum: spectrumState, entries: newEntries })

      // Skeleton fade-out → real entries fade-in
      dispatch({ type: 'SET_TRANSITION', phase: 'fading-out' })
      await new Promise<void>(resolve => setTimeout(resolve, CROSSFADE_OUT_DURATION + 16))

      // One RAF defers opacity-1 write past the DOM swap (real entries now rendered)
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
      dispatch({ type: 'SET_TRANSITION', phase: 'fading-in' })
      await new Promise<void>(resolve => setTimeout(resolve, CROSSFADE_IN_DURATION + 16))
      dispatch({ type: 'SET_TRANSITION', phase: 'idle' })
    } catch {
      setReframeError('Failed to reframe. Try again.')
      dispatch({ type: 'SET_TRANSITION', phase: 'idle' })
    } finally {
      setReframeBuilding(false)
    }
  }

  function handleSort(sortOption: SortOption) {
    if (isTransitioning) return
    closeMenu()
    dispatch({ type: 'SET_TRANSITION', phase: 'sorting' })
    // One RAF so transition state is committed before entries mutate
    requestAnimationFrame(() => {
      dispatch({ type: 'APPLY_SORT', sortOption })
    })
  }

  function handleClearSort() {
    if (isTransitioning) return
    closeMenu()
    dispatch({ type: 'SET_TRANSITION', phase: 'sorting' })
    requestAnimationFrame(() => {
      dispatch({ type: 'CLEAR_SORT' })
    })
  }

  // ── Anchor thumbnail ──────────────────────────────────────────────────────

  const thumbContent = anchorEntry.imageState === 'loaded' && anchorEntry.imageUrl
    ? <img src={anchorEntry.imageUrl} alt={anchorEntry.label}
        style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    : <span style={{ fontSize: 18, color: 'var(--text-secondary)' }}>
        {anchorEntry.label.slice(0, 2)}
      </span>

  return (
    <>
      {/* Anchor thumbnail button */}
      <button
        onClick={openMenu}
        style={{
          position: 'fixed',
          bottom: 24,
          left: 24,
          width: 44,
          height: 44,
          borderRadius: 10,
          background: 'var(--bg-card)',
          border: '1px solid var(--border-active)',
          overflow: 'hidden',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 60,
          padding: 0,
        }}
      >
        {thumbContent}
      </button>

      {/* Menu overlay */}
      {menuOpen && (
        <>
          {/* Backdrop */}
          <div
            onClick={closeMenu}
            style={{
              position: 'fixed',
              inset: 0,
              background: `rgba(0,0,0,${MENU_BACKDROP_OPACITY})`,
              zIndex: 70,
              animation: `fadeIn ${MENU_OPEN_DURATION}ms ease`,
            }}
          />

          {/* Menu panel */}
          <div style={{
            position: 'fixed',
            bottom: 80,
            left: 24,
            background: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 14,
            width: 220,
            overflow: 'hidden',
            zIndex: 80,
            animation: `slideUp ${MENU_OPEN_DURATION}ms ease`,
          }}>
            {menuView === 'actions' && (
              <ActionsList
                factsVisible={factsVisible}
                framingHistory={framingHistory}
                spectrum={spectrum}
                onReframe={() => dispatch({ type: 'SET_MENU_VIEW', view: 'reframe' })}
                onHistory={() => dispatch({ type: 'SET_MENU_VIEW', view: 'history' })}
                onSort={() => dispatch({ type: 'SET_MENU_VIEW', view: 'sort' })}
                onToggleFacts={() => dispatch({ type: 'SET_FACTS_VISIBLE', visible: !factsVisible })}
                onReturnToAnchor={() => { closeMenu(); onReturnToAnchor() }}
                onReprompt={() => { dispatch({ type: 'RESET' }) }}
                onClose={closeMenu}
              />
            )}

            {menuView === 'reframe' && (
              <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  Reframe through:
                </div>
                <input
                  autoFocus
                  value={reframeText}
                  onChange={e => { setReframeText(e.target.value); setReframeError(null) }}
                  onKeyDown={e => e.key === 'Enter' && handleReframe()}
                  placeholder="e.g. historical impact"
                  disabled={reframeBuilding}
                  style={{
                    padding: '8px 10px',
                    fontSize: 13,
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 7,
                    color: 'var(--text-primary)',
                    outline: 'none',
                    width: '100%',
                  }}
                />
                {reframeError && (
                  <div style={{ fontSize: 11, color: '#f87171' }}>{reframeError}</div>
                )}
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    onClick={handleReframe}
                    disabled={!reframeText.trim() || reframeBuilding}
                    style={{
                      flex: 1,
                      padding: '8px 0',
                      fontSize: 13,
                      background: 'var(--text-secondary)',
                      color: 'var(--bg-deep)',
                      border: 'none',
                      borderRadius: 7,
                      cursor: 'pointer',
                      opacity: (!reframeText.trim() || reframeBuilding) ? 0.5 : 1,
                    }}
                  >
                    {reframeBuilding ? 'Building…' : 'Apply'}
                  </button>
                  <button
                    onClick={() => dispatch({ type: 'SET_MENU_VIEW', view: 'actions' })}
                    style={{
                      padding: '8px 12px',
                      fontSize: 13,
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 7,
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                    }}
                  >
                    ←
                  </button>
                </div>

                {/* Suggestions */}
                {spectrum.reframeSuggestions.length > 0 && (
                  <div style={{ marginTop: 4, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {spectrum.reframeSuggestions.map(s => (
                      <button
                        key={s}
                        onClick={() => setReframeText(s)}
                        style={{
                          textAlign: 'left',
                          padding: '6px 8px',
                          fontSize: 12,
                          background: 'transparent',
                          border: 'none',
                          borderRadius: 5,
                          color: 'var(--text-tertiary)',
                          cursor: 'pointer',
                        }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {menuView === 'sort' && (
              <div style={{ padding: '8px 0', display: 'flex', flexDirection: 'column' }}>
                <div style={{ padding: '8px 16px', fontSize: 11, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Sort by
                </div>
                <button
                  onClick={handleClearSort}
                  disabled={!spectrum.activeSort || isTransitioning}
                  style={{
                    display: 'flex', flexDirection: 'column', textAlign: 'left',
                    padding: '10px 16px', background: 'transparent', border: 'none',
                    cursor: (spectrum.activeSort && !isTransitioning) ? 'pointer' : 'default', gap: 2,
                    opacity: (spectrum.activeSort && !isTransitioning) ? 1 : 0.45,
                  }}
                >
                  <span style={{ fontSize: 13, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    Default order
                    {!spectrum.activeSort && <span style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>✓</span>}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>by {spectrum.axis}</span>
                </button>
                <div style={{ height: 1, background: 'var(--border-subtle)', margin: '2px 0' }} />
                {spectrum.sortOptions.map(opt => (
                  <button
                    key={opt.label}
                    onClick={() => handleSort(opt)}
                    disabled={isTransitioning}
                    style={{
                      display: 'flex', flexDirection: 'column', textAlign: 'left',
                      padding: '10px 16px', background: 'transparent', border: 'none',
                      cursor: isTransitioning ? 'default' : 'pointer', gap: 2,
                      opacity: isTransitioning ? 0.45 : 1,
                    }}
                  >
                    <span style={{ fontSize: 13, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      {opt.label}
                      {spectrum.activeSort?.label === opt.label && <span style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>✓</span>}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{opt.description}</span>
                  </button>
                ))}
                <div style={{ height: 1, background: 'var(--border-subtle)', margin: '4px 0' }} />
                <button
                  onClick={() => dispatch({ type: 'SET_MENU_VIEW', view: 'actions' })}
                  style={{
                    padding: '8px 16px', fontSize: 13, background: 'transparent',
                    border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', textAlign: 'left',
                  }}
                >
                  ← Back
                </button>
              </div>
            )}

            {menuView === 'history' && (
              <div style={{ padding: '8px 0', display: 'flex', flexDirection: 'column' }}>
                <div style={{ padding: '8px 16px', fontSize: 11, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Framing history
                </div>
                {framingHistory.length === 0 ? (
                  <div style={{ padding: '8px 16px', fontSize: 13, color: 'var(--text-tertiary)' }}>
                    No framings yet
                  </div>
                ) : (
                  framingHistory.map((f, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        dispatch({ type: 'SET_MENU_VIEW', view: 'reframe' })
                        setReframeText(f)
                      }}
                      style={{
                        textAlign: 'left',
                        padding: '8px 16px',
                        fontSize: 13,
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                      }}
                    >
                      {f}
                    </button>
                  ))
                )}
                <div style={{ height: 1, background: 'var(--border-subtle)', margin: '4px 0' }} />
                <button
                  onClick={() => dispatch({ type: 'SET_MENU_VIEW', view: 'actions' })}
                  style={{
                    padding: '8px 16px',
                    fontSize: 13,
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-tertiary)',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  ← Back
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </>
  )
}

// ── Actions list sub-component ────────────────────────────────────────────

interface ActionsListProps {
  factsVisible: boolean
  framingHistory: string[]
  spectrum: { system: string; axis: string; sortOptions: SortOption[]; activeSort: SortOption | null }
  onReframe: () => void
  onHistory: () => void
  onSort: () => void
  onToggleFacts: () => void
  onReturnToAnchor: () => void
  onReprompt: () => void
  onClose: () => void
}

function ActionsList({
  factsVisible, framingHistory, spectrum,
  onReframe, onHistory, onSort, onToggleFacts, onReturnToAnchor, onReprompt,
}: ActionsListProps) {
  const actions = [
    { label: 'Re-prompt', sub: 'start over', action: onReprompt },
    { label: 'Re-frame', sub: spectrum.axis, action: onReframe },
    { label: 'Return to anchor', sub: null, action: onReturnToAnchor },
    { label: factsVisible ? 'Hide facts' : 'Show facts', sub: null, action: onToggleFacts },
    ...(spectrum.sortOptions.length > 0
      ? [{ label: 'Sort entries', sub: spectrum.activeSort ? spectrum.activeSort.label : null, action: onSort }]
      : []),
    ...(framingHistory.length > 0
      ? [{ label: 'Framing history', sub: `${framingHistory.length} saved`, action: onHistory }]
      : []),
  ]

  return (
    <div style={{ padding: '8px 0', display: 'flex', flexDirection: 'column' }}>
      {actions.map((a, i) => (
        <button
          key={i}
          onClick={a.action}
          style={{
            display: 'flex',
            flexDirection: 'column',
            textAlign: 'left',
            padding: '10px 16px',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            gap: 1,
          }}
        >
          <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>{a.label}</span>
          {a.sub && <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{a.sub}</span>}
        </button>
      ))}
    </div>
  )
}
