'use client'

import { useState } from 'react'
import { useAppConfig } from '@/app/state/AppConfigContext'

export function LiveAPIIndicator() {
  const useLiveApi = useAppConfig()
  const [showInstructions, setShowInstructions] = useState(false)

  if (useLiveApi === null) {
    return null
  }

  const isActive = useLiveApi
  const text = isActive ? 'LIVE API ACTIVE' : 'LIVE API DISABLED'
  const dotColor = isActive ? '#ef4444' : '#71717a'

  const containerStyle: React.CSSProperties = {
    position: 'fixed',
    bottom: 24,
    right: 24,
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    alignItems: 'flex-end',
    zIndex: 50,
  }

  const buttonStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '8px 12px',
    borderRadius: '9999px',
    background: 'var(--bg-card)',
    border: '1px solid var(--border-active)',
    color: 'var(--text-primary)',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: 500,
    transition: 'border-color 200ms',
  }

  const instructionsStyle: React.CSSProperties = {
    background: 'var(--bg-card-active)',
    color: 'var(--text-primary)',
    fontSize: '12px',
    borderRadius: '8px',
    padding: '8px 12px',
    maxWidth: '240px',
    border: '1px solid var(--border-active)',
    lineHeight: 1.5,
  }

  const dotStyle: React.CSSProperties = {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: dotColor,
    flexShrink: 0,
  }

  return (
    <div style={containerStyle}>
      {showInstructions && (
        <div style={instructionsStyle}>
          Edit <code style={{ background: 'var(--bg-surface)', padding: '2px 4px', borderRadius: '4px' }}>.env.local</code> and refresh to toggle.
        </div>
      )}

      <button
        onClick={() => setShowInstructions(!showInstructions)}
        style={buttonStyle}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = 'var(--border-subtle)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = 'var(--border-active)'
        }}
        title="Click for instructions"
      >
        <div style={dotStyle} />
        <span>{text}</span>
      </button>
    </div>
  )
}
