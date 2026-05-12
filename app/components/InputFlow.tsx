'use client'

import { useState, useRef, useEffect, type FormEvent, type KeyboardEvent } from 'react'
import { useAppDispatch } from '@/app/state/AppStateProvider'
import type { AppEntry, SpectrumState } from '@/app/state/types'
import type { SpectrumResponse } from '@/lib/spectrum/types'
import StarField from './StarField'
import { useTuning } from '@/app/hooks/useTuning'

type Phase = 'idle' | 'validating' | 'corrected' | 'ambiguous' | 'building'

export default function InputFlow() {
  const dispatch = useAppDispatch()
  const inputRef = useRef<HTMLInputElement>(null)
  const tuning = useTuning()

  const [phase, setPhase] = useState<Phase>('idle')
  const [raw, setRaw] = useState('')
  const [corrected, setCorrected] = useState('')
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)

  // Slow ambient drift for the star field on the input screen.
  const driftRef = useRef(0)
  useEffect(() => {
    let rafId: number
    function step() { driftRef.current += 0.3; rafId = requestAnimationFrame(step) }
    rafId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafId)
  }, [])

  async function handleSubmit(concept: string) {
    const trimmed = concept.trim()
    if (!trimmed) return

    setError(null)
    setPhase('validating')

    try {
      const res = await fetch('/api/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: trimmed }),
      })

      if (!res.ok) throw new Error('validate_failed')

      const data: { valid: boolean; corrected_input: string; suggestions: string[] } = await res.json()

      if (!data.valid) {
        setError("That doesn't seem to be a recognizable concept. Try something else.")
        setPhase('idle')
        return
      }

      if (data.suggestions.length > 0) {
        // Ambiguous
        setSuggestions(data.suggestions)
        setCorrected(data.corrected_input)
        setPhase('ambiguous')
        return
      }

      if (data.corrected_input.toLowerCase() !== trimmed.toLowerCase()) {
        // Corrected
        setCorrected(data.corrected_input)
        setPhase('corrected')
        return
      }

      // Clean — go straight to building
      await buildSpectrum(data.corrected_input)
    } catch {
      setError('Something went wrong. Please try again.')
      setPhase('idle')
    }
  }

  async function buildSpectrum(concept: string, framing?: string) {
    setPhase('building')
    setError(null)

    try {
      const res = await fetch('/api/spectrum', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concept, ...(framing ? { framing } : {}) }),
      })

      if (!res.ok) throw new Error('spectrum_failed')

      const data: SpectrumResponse = await res.json()

      const spectrumState: SpectrumState = {
        system: data.system,
        axis: data.axis,
        anchorPosition: data.anchor_position,
        isExtreme: data.is_extreme,
        framing: framing ?? null,
        reframeSuggestions: data.reframe_suggestions,
        sortOptions: data.sort_options,
        activeSort: null,
      }

      const entries: AppEntry[] = data.entries.map(e => ({
        ...e,
        imageUrl: null,
        imageState: 'idle' as const,
        factsState: e.facts ? 'loaded' as const : 'idle' as const,
      }))

      dispatch({ type: 'SET_SPECTRUM', spectrum: spectrumState, entries })
      dispatch({ type: 'SET_INPUT_STATE', patch: { raw, corrected: concept } })
      dispatch({ type: 'SET_TRANSITION', phase: 'skeleton' })
      dispatch({ type: 'SET_APP_PHASE', phase: 'slider' })
    } catch {
      setError('Failed to generate spectrum. Please try again.')
      setPhase('idle')
    }
  }

  function onFormSubmit(e: FormEvent) {
    e.preventDefault()
    handleSubmit(raw)
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') handleSubmit(raw)
  }

  // ── Render ────────────────────────────────────────────────────────────────

  let content: React.ReactNode

  if (phase === 'corrected') {
    content = (
      <div style={cardStyle}>
        <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          Did you mean:
        </div>
        <div style={{
          fontSize: 22,
          fontWeight: 600,
          color: 'var(--text-primary)',
          padding: '12px 16px',
          background: 'var(--bg-surface)',
          borderRadius: 8,
          border: '1px solid var(--border-active)',
        }}>
          {corrected}
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={() => buildSpectrum(corrected)}
            style={primaryButtonStyle}
          >
            Yes, use this
          </button>
          <button
            onClick={() => { setCorrected(''); setPhase('idle'); setTimeout(() => inputRef.current?.focus(), 50) }}
            style={secondaryButtonStyle}
          >
            No, retype
          </button>
        </div>
      </div>
    )
  } else if (phase === 'ambiguous') {
    content = (
      <div style={cardStyle}>
        <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          Which do you mean?
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {suggestions.map(s => (
            <button
              key={s}
              onClick={() => buildSpectrum(s)}
              style={{
                ...secondaryButtonStyle,
                textAlign: 'left',
                padding: '10px 14px',
              }}
            >
              {s}
            </button>
          ))}
        </div>
        <button
          onClick={() => { setSuggestions([]); setPhase('idle'); setTimeout(() => inputRef.current?.focus(), 50) }}
          style={{ ...secondaryButtonStyle, fontSize: 12, color: 'var(--text-tertiary)' }}
        >
          ← Back
        </button>
      </div>
    )
  } else if (phase === 'building') {
    content = (
      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
        <div style={spinnerStyle} />
        <div style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
          Building spectrum…
        </div>
      </div>
    )
  } else {
    content = (
      <div style={cardStyle}>
        <div style={{ fontSize: 13, color: 'var(--text-secondary)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
          system-slider
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <input
            ref={inputRef}
            autoFocus
            value={raw}
            onChange={e => { setRaw(e.target.value); setError(null) }}
            onKeyDown={onKeyDown}
            placeholder="Enter a concept…"
            disabled={phase === 'validating'}
            style={inputStyle}
          />
          {error && (
            <div style={{ fontSize: 12, color: '#f87171', padding: '2px 4px' }}>
              {error}
            </div>
          )}
        </div>
        <button
          onClick={onFormSubmit}
          disabled={phase === 'validating' || !raw.trim()}
          style={{
            ...primaryButtonStyle,
            opacity: (phase === 'validating' || !raw.trim()) ? 0.5 : 1,
          }}
        >
          {phase === 'validating' ? 'Validating…' : 'Explore'}
        </button>
      </div>
    )
  }

  return (
    <div style={containerStyle}>
      {tuning.enableStarField && <StarField scrollOffsetRef={driftRef} />}
      {content}
    </div>
  )
}

// ── Shared styles ─────────────────────────────────────────────────────────

const containerStyle: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: 'var(--bg-deep)',
}

const cardStyle: React.CSSProperties = {
  width: '100%',
  maxWidth: 420,
  padding: 32,
  background: 'var(--bg-card)',
  border: '1px solid var(--border-subtle)',
  borderRadius: 16,
  display: 'flex',
  flexDirection: 'column',
  gap: 20,
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '12px 14px',
  fontSize: 16,
  background: 'var(--bg-surface)',
  border: '1px solid var(--border-subtle)',
  borderRadius: 8,
  color: 'var(--text-primary)',
  outline: 'none',
}

const primaryButtonStyle: React.CSSProperties = {
  padding: '11px 20px',
  fontSize: 14,
  fontWeight: 500,
  background: 'var(--text-secondary)',
  color: 'var(--bg-deep)',
  border: 'none',
  borderRadius: 8,
  cursor: 'pointer',
}

const secondaryButtonStyle: React.CSSProperties = {
  padding: '10px 16px',
  fontSize: 14,
  background: 'var(--bg-surface)',
  border: '1px solid var(--border-subtle)',
  borderRadius: 8,
  color: 'var(--text-secondary)',
  cursor: 'pointer',
}

const spinnerStyle: React.CSSProperties = {
  width: 28,
  height: 28,
  borderRadius: '50%',
  border: '2px solid var(--border-subtle)',
  borderTopColor: 'var(--text-secondary)',
  animation: 'spin 0.7s linear infinite',
}
