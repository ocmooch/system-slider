'use client'

import type React from 'react'

interface Props {
  thumbRef: React.RefObject<HTMLDivElement | null>
  trackRef: React.RefObject<HTMLDivElement | null>
  onThumbPointerDown: (e: React.PointerEvent) => void
  onTrackPointerDown: (e: React.PointerEvent) => void
  portrait?: boolean
}

export default function SliderChrome({ thumbRef, trackRef, onThumbPointerDown, onTrackPointerDown, portrait = false }: Props) {
  const wrapStyle: React.CSSProperties = portrait
    ? {
        position: 'fixed',
        right: 28,
        top: '50%',
        transform: 'translateY(-50%)',
        height: 'clamp(180px, 40vh, 400px)',
        zIndex: 50,
        padding: '0 8px',
      }
    : {
        position: 'fixed',
        bottom: 28,
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'clamp(180px, 40vw, 400px)',
        zIndex: 50,
        padding: '8px 0',
      }

  const trackStyle: React.CSSProperties = portrait
    ? {
        position: 'relative',
        width: 3,
        height: '100%',
        background: 'var(--chrome-track)',
        borderRadius: 2,
        cursor: 'pointer',
        touchAction: 'none',
      }
    : {
        position: 'relative',
        height: 3,
        background: 'var(--chrome-track)',
        borderRadius: 2,
        cursor: 'pointer',
        touchAction: 'none',
      }

  const thumbStyle: React.CSSProperties = portrait
    ? {
        position: 'absolute',
        left: '50%',
        top: 0,
        transform: 'translateX(-50%)',
        width: 18,
        height: 18,
        borderRadius: '50%',
        background: 'var(--chrome-thumb)',
        cursor: 'grab',
        touchAction: 'none',
        userSelect: 'none',
      }
    : {
        position: 'absolute',
        top: '50%',
        left: 0,
        transform: 'translateY(-50%)',
        width: 18,
        height: 18,
        borderRadius: '50%',
        background: 'var(--chrome-thumb)',
        cursor: 'grab',
        touchAction: 'none',
        userSelect: 'none',
      }

  return (
    <div style={wrapStyle}>
      <div ref={trackRef} onPointerDown={onTrackPointerDown} style={trackStyle}>
        <div ref={thumbRef} onPointerDown={onThumbPointerDown} style={thumbStyle} />
      </div>
    </div>
  )
}
