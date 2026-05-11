'use client'

// Dev-only tuning overlay. Active only when NEXT_PUBLIC_DEV_TOOLS=true.
// Mirrors the artifact TuningPanel API — same visual design, React state.

import { useState } from 'react'
import { useTuningContext, DEFAULT_TUNING } from '@/app/state/TuningContext'
import {
  ENABLE_STAR_FIELD,
  STAR_COUNT, STAR_LAYER_SPEEDS, STAR_RADII, STAR_OPACITIES,
} from '@/app/constants'

const DEV_TOOLS = process.env.NEXT_PUBLIC_DEV_TOOLS === 'true'

// ── Sub-components ────────────────────────────────────────────────────────

function SliderRow({ label, value, defaultVal, min, max, step, decimals = 2, onChange }: {
  label: string; value: number; defaultVal: number
  min: number; max: number; step: number; decimals?: number
  onChange: (v: number) => void
}) {
  const disp    = value.toFixed(decimals)
  const changed = disp !== defaultVal.toFixed(decimals)
  return (
    <div className="tune-row">
      <span className="tune-label">{label}</span>
      <input
        className="tune-slider" type="range"
        min={min} max={max} step={step} value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
      />
      <span className={`tune-value${changed ? ' changed' : ''}`}>{disp}</span>
    </div>
  )
}

function ToggleRow({ label, value, onChange }: {
  label: string; value: boolean; onChange: (v: boolean) => void
}) {
  return (
    <div className="tune-row">
      <span className="tune-label">{label}</span>
      <input
        className="tune-toggle" type="checkbox"
        checked={value} onChange={e => onChange(e.target.checked)}
      />
    </div>
  )
}

function Section({ label }: { label: string }) {
  return <div className="tune-section">{label}</div>
}

// ── Scope component ───────────────────────────────────────────────────────

function ScopeBlock({ id, label, current, collapsed, onToggle, onReset, children }: {
  id: string; label: string; current: boolean
  collapsed: boolean; onToggle: () => void; onReset: () => void
  children: React.ReactNode
}) {
  return (
    <div className={`scope-block${current ? '' : ' inherited'}`} id={`scope-${id}`}>
      <div className="scope-header" onClick={onToggle}>
        <span className={`scope-title${current ? ' current' : ''}`}>
          {current ? '' : 'inherited · '}{label}
        </span>
        <div className="scope-controls">
          <button className="scope-reset-btn" onClick={e => { e.stopPropagation(); onReset(); }}>
            defaults
          </button>
          <span className="scope-toggle-btn">{collapsed ? '▸' : '▾'}</span>
        </div>
      </div>
      <div className={`scope-rows ${collapsed ? 'collapsed' : 'expanded'}`} id={`rows-${id}`}>
        {children}
      </div>
    </div>
  )
}

// ── Main panel ────────────────────────────────────────────────────────────

export function TuningPanel() {
  const ctx = useTuningContext()
  const [open, setOpen]           = useState(false)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  if (!DEV_TOOLS || !ctx) return null

  const { values, set, reset } = ctx

  function toggleScope(id: string) {
    setCollapsed(prev => ({ ...prev, [id]: !prev[id] }))
  }

  function resetU6() {
    set('enableStarField', DEFAULT_TUNING.enableStarField)
    set('starCount',       [...DEFAULT_TUNING.starCount] as [number, number, number])
    set('starLayerSpeeds', [...DEFAULT_TUNING.starLayerSpeeds] as [number, number, number])
    set('starRadii',       [...DEFAULT_TUNING.starRadii] as [number, number, number])
    set('starOpacities',   [...DEFAULT_TUNING.starOpacities] as [number, number, number])
  }

  return (
    <div id="dev-tuning-wrap">
      <div id="tuning-bar">

        <button id="tuning-toggle" onClick={() => setOpen(o => !o)}>
          {open ? '▾' : '▸'} tuning
        </button>

        <div id="tuning-panel" className={open ? 'open' : ''}>
          <div id="tuning-inner">

            {/* ── U6 · Star Field Canvas ── */}
            <ScopeBlock
              id="u6" label="u6 · star field canvas" current
              collapsed={!!collapsed['u6']}
              onToggle={() => toggleScope('u6')}
              onReset={resetU6}
            >
              <ToggleRow
                label="ENABLE_STAR_FIELD"
                value={values.enableStarField}
                onChange={v => set('enableStarField', v)}
              />
              <Section label="star density" />
              {([0, 1, 2] as const).map(li => (
                <SliderRow key={li}
                  label={`starCount[${li}] ${['foreground', 'mid', 'background'][li]}`}
                  value={values.starCount[li]}
                  defaultVal={STAR_COUNT[li]}
                  min={5} max={400} step={1} decimals={0}
                  onChange={v => {
                    const next = [...values.starCount] as [number, number, number]
                    next[li] = Math.round(v)
                    set('starCount', next)
                  }}
                />
              ))}
              <Section label="parallax speed" />
              {([0, 1, 2] as const).map(li => (
                <SliderRow key={li}
                  label={`speedMult[${li}] ${['foreground', 'mid', 'background'][li]}`}
                  value={values.starLayerSpeeds[li]}
                  defaultVal={STAR_LAYER_SPEEDS[li]}
                  min={0.02} max={2.0} step={0.02} decimals={2}
                  onChange={v => {
                    const next = [...values.starLayerSpeeds] as [number, number, number]
                    next[li] = v
                    set('starLayerSpeeds', next)
                  }}
                />
              ))}
              <Section label="star radius (px)" />
              {([0, 1, 2] as const).map(li => (
                <SliderRow key={li}
                  label={`starRadius[${li}] ${['foreground', 'mid', 'background'][li]}`}
                  value={values.starRadii[li]}
                  defaultVal={STAR_RADII[li]}
                  min={0.5} max={5.0} step={0.1} decimals={1}
                  onChange={v => {
                    const next = [...values.starRadii] as [number, number, number]
                    next[li] = v
                    set('starRadii', next)
                  }}
                />
              ))}
              <Section label="star opacity" />
              {([0, 1, 2] as const).map(li => (
                <SliderRow key={li}
                  label={`starOpacity[${li}] ${['foreground', 'mid', 'background'][li]}`}
                  value={values.starOpacities[li]}
                  defaultVal={STAR_OPACITIES[li]}
                  min={0.0} max={1.0} step={0.02} decimals={2}
                  onChange={v => {
                    const next = [...values.starOpacities] as [number, number, number]
                    next[li] = v
                    set('starOpacities', next)
                  }}
                />
              ))}
            </ScopeBlock>

            <div id="tuning-footer">
              <button className="footer-btn" onClick={() => location.reload()}>refresh</button>
              <div className="footer-btns">
                <button className="footer-btn" onClick={reset}>reset all defaults</button>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  )
}
