'use client'

import {
  SCALE_FALLOFF, OPACITY_FALLOFF, ENTRY_WIDTH,
  IMAGE_SCALE_WHEN_FACTS, FACTS_TRANSITION_DURATION,
} from '@/app/constants'
import type { AppEntry } from '@/app/state/types'

interface Props {
  entry: AppEntry
  distanceFromCenter: number
  isActive: boolean
  factsVisible: boolean
}

export default function EntryCard({ entry, distanceFromCenter, isActive, factsVisible }: Props) {
  const absDist = Math.abs(distanceFromCenter)
  const scale = Math.max(0.4, 1 - absDist * SCALE_FALLOFF)
  const opacity = Math.max(0.2, 1 - absDist * OPACITY_FALLOFF)
  const showFacts = isActive && factsVisible && !!entry.facts

  return (
    <div
      style={{
        width: ENTRY_WIDTH,
        flexShrink: 0,
        transform: `scale(${scale})`,
        opacity,
        transition: 'transform 0.15s ease, opacity 0.15s ease',
      }}
    >
      <div style={{
        background: isActive ? 'var(--bg-card-active)' : 'var(--bg-card)',
        border: `1px solid ${isActive ? 'var(--border-active)' : 'var(--border-subtle)'}`,
        borderRadius: 12,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        transition: `background ${FACTS_TRANSITION_DURATION}ms ease, border-color ${FACTS_TRANSITION_DURATION}ms ease`,
      }}>
        {/* Image area */}
        <div style={{
          height: 160,
          position: 'relative',
          overflow: 'hidden',
          background: 'var(--bg-surface)',
          flexShrink: 0,
        }}>
          {entry.imageState === 'loaded' && entry.imageUrl ? (
            <img
              src={entry.imageUrl}
              alt={entry.label}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: showFacts
                  ? `scale(${IMAGE_SCALE_WHEN_FACTS})`
                  : 'scale(1)',
                transition: `transform ${FACTS_TRANSITION_DURATION}ms ease`,
              }}
            />
          ) : entry.imageState === 'loading' ? (
            <div style={{
              width: '100%',
              height: '100%',
              background: 'linear-gradient(90deg, var(--bg-card) 25%, var(--bg-card-active) 50%, var(--bg-card) 75%)',
              backgroundSize: '200% 100%',
              animation: 'shimmer 1.4s infinite',
            }} />
          ) : (
            <div style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-dim)',
              fontSize: 36,
            }}>
              ◻
            </div>
          )}

          {/* Position badge */}
          <div style={{
            position: 'absolute',
            top: 8,
            right: 8,
            background: 'rgba(0,0,0,0.55)',
            borderRadius: 4,
            padding: '2px 6px',
            fontSize: 11,
            fontWeight: 500,
            color: 'var(--text-tertiary)',
            letterSpacing: '0.02em',
          }}>
            {entry.position}
          </div>
        </div>

        {/* Label */}
        <div style={{
          padding: '10px 12px 8px',
          fontSize: 14,
          fontWeight: 500,
          color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          flexShrink: 0,
          transition: `color ${FACTS_TRANSITION_DURATION}ms ease`,
        }}>
          {entry.label}
        </div>

        {/* Facts panel */}
        <div style={{
          maxHeight: showFacts ? 200 : 0,
          overflow: 'hidden',
          transition: `max-height ${FACTS_TRANSITION_DURATION}ms ease`,
        }}>
          {entry.factsState === 'loading' ? (
            <div style={{ padding: '0 12px 12px' }}>
              <div style={{
                height: 10,
                borderRadius: 4,
                background: 'var(--bg-card)',
                marginBottom: 6,
                width: '90%',
              }} />
              <div style={{
                height: 10,
                borderRadius: 4,
                background: 'var(--bg-card)',
                width: '70%',
              }} />
            </div>
          ) : (
            <div style={{
              padding: '0 12px 12px',
              fontSize: 12,
              lineHeight: 1.65,
              color: 'var(--text-secondary)',
            }}>
              {entry.facts}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
