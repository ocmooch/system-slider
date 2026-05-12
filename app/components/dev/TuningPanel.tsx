'use client'

// Dev-only tuning overlay. Active only when NEXT_PUBLIC_DEV_TOOLS=true.
// Mirrors the artifact TuningPanel API — same visual design, React state.

import { useState, useEffect, useRef } from 'react'
import { useTuningContext, DEFAULT_TUNING, type ExitConditionResult, type ExitConditionRegistry } from '@/app/state/TuningContext'
import {
  STAR_COUNT, STAR_LAYER_SPEEDS, STAR_RADII, STAR_OPACITIES,
} from '@/app/constants'

const DEV_TOOLS = process.env.NEXT_PUBLIC_DEV_TOOLS === 'true'

// ── Export schema types ───────────────────────────────────────────────────

type ExportStatus = 'values-ready' | 'prompt-only' | 'exit-conditions-met' | 'in-progress'

type TuningExport = {
  schema: 'tuning-export/v1'
  meta: {
    timestamp: string
    scope: string
    scope_label: string
    context: 'spike' | 'app'
    artifact_id: string | null
  }
  status: ExportStatus
  exit_conditions: {
    conditions: ExitConditionResult[]
    all_passed: boolean
    any_evaluated: boolean
  }
  values: {
    changed: Record<string, unknown>
    unchanged: string[]
    defaults: Record<string, unknown>
  }
  prompt: string | null
}

// ── Static exit condition definitions ─────────────────────────────────────
// Sourced from each spike's pre-build.md exit condition section.

const SCOPE_EXIT_CONDITIONS: ExitConditionRegistry = {
  u6: [
    { id: 'u6-ec-1', label: 'Stars render across all depth layers with distinct visual character (size, brightness)', passed: null },
    { id: 'u6-ec-2', label: 'Each layer moves at a visibly different rate — foreground faster than background', passed: null },
    { id: 'u6-ec-3', label: 'Overall effect reads as travel through space, not a list being scrolled', passed: null },
    { id: 'u6-ec-4', label: 'ENABLE_STAR_FIELD toggle produces clean dark background with no canvas or RAF activity', passed: null },
  ],
}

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

// ── Exit condition row ────────────────────────────────────────────────────

function ExitConditionRow({ condition, onSet }: {
  condition: ExitConditionResult
  onSet: (passed: boolean | null, note?: string) => void
}) {
  const [note, setNote] = useState(condition.note ?? '')

  return (
    <div>
      <div className="exit-condition-row">
        <div className="ec-toggle">
          <button
            className={`ec-btn${condition.passed === true ? ' active-pass' : ''}`}
            onClick={() => onSet(condition.passed === true ? null : true)}
            title="pass"
          >✓</button>
          <button
            className={`ec-btn${condition.passed === false ? ' active-fail' : ''}`}
            onClick={() => onSet(condition.passed === false ? null : false)}
            title="fail"
          >✗</button>
        </div>
        <span className="ec-label">{condition.label}</span>
      </div>
      {condition.passed === false && (
        <textarea
          className="ec-note"
          placeholder="Note what's wrong…"
          value={note}
          onChange={e => { setNote(e.target.value); onSet(false, e.target.value) }}
        />
      )}
    </div>
  )
}

// ── Exit conditions subsection ────────────────────────────────────────────

function ExitConditionsBlock({ scope, conditions, onSet, onReset }: {
  scope: string
  conditions: ExitConditionResult[]
  onSet: (id: string, passed: boolean | null, note?: string) => void
  onReset: () => void
}) {
  if (!conditions.length) return null

  const passed = conditions.filter(c => c.passed === true).length
  const failed = conditions.filter(c => c.passed === false).length
  const total  = conditions.length

  const badgeText = passed === total
    ? `all pass`
    : failed > 0
      ? `${failed} fail`
      : `${passed}/${total}`
  const badgeClass = passed === total ? 'scope-badge all-pass' : failed > 0 ? 'scope-badge has-fail' : 'scope-badge'

  return (
    <div className="exit-conditions">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <span className="exit-conditions-label">
          exit conditions
          <span className={badgeClass} style={{ marginLeft: 6 }}>{badgeText}</span>
        </span>
        <button
          className="scope-reset-btn"
          onClick={onReset}
          style={{ fontSize: 9 }}
        >
          clear
        </button>
      </div>
      {conditions.map(c => (
        <ExitConditionRow
          key={c.id}
          condition={c}
          onSet={(passed, note) => onSet(c.id, passed, note)}
        />
      ))}
    </div>
  )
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

// ── Export footer ─────────────────────────────────────────────────────────

function ExportFooter({ scopeId, scopeLabel }: { scopeId: string; scopeLabel: string }) {
  const ctx = useTuningContext()!
  const [exportCtx, setExportCtx] = useState<'app' | 'spike'>('app')
  const [artifactId, setArtifactId] = useState('')
  const [promptText, setPromptText] = useState('')
  const [statusOverride, setStatusOverride] = useState<ExportStatus | 'auto'>('auto')
  const [showPrompt, setShowPrompt] = useState(false)
  const [confirmVisible, setConfirmVisible] = useState(false)
  const confirmTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const conditions = ctx.exitConditions[scopeId] ?? []
  const allPassed     = conditions.length > 0 && conditions.every(c => c.passed === true)
  const anyFailed     = conditions.some(c => c.passed === false)
  const anyEvaluated  = conditions.some(c => c.passed !== null)

  // Diff current values against DEFAULT_TUNING
  const vals = ctx.values
  const changed: Record<string, unknown> = {}
  const defaults: Record<string, unknown> = {}
  const unchanged: string[] = []

  function arrayEq(a: unknown[], b: unknown[]) {
    return a.length === b.length && a.every((v, i) => v === b[i])
  }

  for (const k of Object.keys(DEFAULT_TUNING) as Array<keyof typeof DEFAULT_TUNING>) {
    const cur = vals[k]
    const def = DEFAULT_TUNING[k]
    const isDiff = Array.isArray(cur) && Array.isArray(def)
      ? !arrayEq(cur, def)
      : cur !== def
    if (isDiff) {
      changed[k] = cur
      defaults[k] = def
    } else {
      unchanged.push(k)
    }
  }

  const hasChanges = Object.keys(changed).length > 0

  // Auto-suggest status
  function suggestStatus(): ExportStatus {
    if (allPassed) return 'exit-conditions-met'
    if (conditions.some(c => c.passed !== null)) {
      if (anyFailed && !hasChanges) return 'prompt-only'
      if (anyFailed && hasChanges) return 'values-ready'
    }
    if (conditions.some(c => c.passed === null)) return 'in-progress'
    return hasChanges ? 'values-ready' : 'in-progress'
  }

  const effectiveStatus: ExportStatus = statusOverride === 'auto' ? suggestStatus() : statusOverride

  function buildExport(): TuningExport {
    return {
      schema: 'tuning-export/v1',
      meta: {
        timestamp: new Date().toISOString(),
        scope: scopeId,
        scope_label: scopeLabel,
        context: exportCtx,
        artifact_id: exportCtx === 'spike' && artifactId.trim() ? artifactId.trim() : null,
      },
      status: effectiveStatus,
      exit_conditions: {
        conditions,
        all_passed: allPassed,
        any_evaluated: anyEvaluated,
      },
      values: { changed, unchanged, defaults },
      prompt: promptText.trim() || null,
    }
  }

  async function handleExport() {
    const payload = buildExport()
    const json = JSON.stringify(payload, null, 2)

    try {
      await navigator.clipboard.writeText(json)
    } catch {
      // Fallback: open in new tab as data URI for copy
      window.open('data:application/json,' + encodeURIComponent(json))
    }

    // Attempt disk write (silently skip if endpoint unavailable)
    fetch('/api/dev/tuning-export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: json,
    }).catch(() => {})

    // Show confirmation flash
    clearTimeout(confirmTimer.current)
    setConfirmVisible(true)
    confirmTimer.current = setTimeout(() => setConfirmVisible(false), 1800)
  }

  return (
    <div id="export-section">
      <div id="export-status-row">
        <span style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>export</span>
        <select
          id="export-status"
          value={statusOverride}
          onChange={e => setStatusOverride(e.target.value as ExportStatus | 'auto')}
        >
          <option value="auto">auto · {suggestStatus()}</option>
          <option value="values-ready">values-ready</option>
          <option value="prompt-only">prompt-only</option>
          <option value="exit-conditions-met">exit-conditions-met</option>
          <option value="in-progress">in-progress</option>
        </select>
        <select
          id="export-context-select"
          value={exportCtx}
          onChange={e => setExportCtx(e.target.value as 'app' | 'spike')}
          style={{ fontSize: 11, fontFamily: 'monospace', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 4, color: 'var(--text-secondary)', padding: '3px 6px' }}
        >
          <option value="app">app</option>
          <option value="spike">spike</option>
        </select>
        <button
          style={{ fontSize: 10, fontFamily: 'monospace', background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: '2px 4px' }}
          onClick={() => setShowPrompt(p => !p)}
        >{showPrompt ? '▾ prompt' : '▸ prompt'}</button>
      </div>
      {exportCtx === 'spike' && (
        <input
          style={{ width: '100%', fontSize: 11, fontFamily: 'monospace', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 4, color: 'var(--text-secondary)', padding: '3px 6px', marginBottom: 6 }}
          placeholder="artifact-id (e.g. u6-star-field)"
          value={artifactId}
          onChange={e => setArtifactId(e.target.value)}
        />
      )}
      {(showPrompt || effectiveStatus === 'prompt-only') && (
        <textarea
          id="export-prompt"
          placeholder="Describe what you observed, what needs to change, or any context for the next session…"
          value={promptText}
          onChange={e => setPromptText(e.target.value)}
        />
      )}
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <button id="export-btn" onClick={handleExport}>
          export JSON
        </button>
        <span id="export-confirm" className={confirmVisible ? 'visible' : ''}>
          copied ✓
        </span>
      </div>
    </div>
  )
}

// ── Main panel ────────────────────────────────────────────────────────────

export function TuningPanel() {
  const ctx = useTuningContext()
  const [open, setOpen]           = useState(false)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  // Register exit conditions on mount
  useEffect(() => {
    if (!ctx) return
    for (const [scope, conditions] of Object.entries(SCOPE_EXIT_CONDITIONS)) {
      ctx.initExitConditions(scope, conditions)
    }
  }, [ctx])

  if (!DEV_TOOLS || !ctx) return null

  const { values, exitConditions, set, reset, setExitCondition, resetExitConditions } = ctx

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

              <ExitConditionsBlock
                scope="u6"
                conditions={exitConditions['u6'] ?? []}
                onSet={(id, passed, note) => setExitCondition('u6', id, passed, note)}
                onReset={() => resetExitConditions('u6')}
              />
            </ScopeBlock>

            <div id="tuning-footer">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px 8px', borderTop: '1px solid var(--border-subtle)' }}>
                <button className="footer-btn" onClick={() => location.reload()}>refresh</button>
                <button className="footer-btn" onClick={reset}>reset all defaults</button>
              </div>
              <div style={{ padding: '0 16px 12px' }}>
                <ExportFooter scopeId="u6" scopeLabel="star field canvas" />
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  )
}
