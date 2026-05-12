'use client'

import { ENTRY_WIDTH } from '@/app/constants'

export default function SkeletonCard() {
  return (
    <div
      className="entry-card"
      style={{
        width: ENTRY_WIDTH,
        flexShrink: 0,
      }}
    >
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 12,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
      }}>
        {/* Shimmer overlay */}
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.04) 50%, transparent 100%)',
          animation: 'skeleton-pulse 1.4s ease-in-out infinite',
          zIndex: 1,
        }} />
        {/* Image area placeholder */}
        <div style={{
          height: 160,
          background: 'var(--bg-surface)',
          flexShrink: 0,
        }} />
        {/* Label placeholder */}
        <div style={{ padding: '10px 12px 8px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ height: 10, borderRadius: 4, background: 'rgba(255,255,255,0.05)', width: '70%' }} />
        </div>
      </div>
    </div>
  )
}
