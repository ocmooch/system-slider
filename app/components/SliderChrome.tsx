'use client'

import type React from 'react'

interface Props {
  thumbRef: React.RefObject<HTMLDivElement | null>
  trackRef: React.RefObject<HTMLDivElement | null>
  onThumbPointerDown: (e: React.PointerEvent) => void
  onTrackPointerDown: (e: React.PointerEvent) => void
}

export default function SliderChrome({ thumbRef, trackRef, onThumbPointerDown, onTrackPointerDown }: Props) {
  return (
    <div style={{
      position: 'fixed',
      bottom: 28,
      left: '50%',
      transform: 'translateX(-50%)',
      width: 'clamp(180px, 40vw, 400px)',
      zIndex: 50,
      padding: '8px 0',
    }}>
      {/* Track */}
      <div
        ref={trackRef}
        onPointerDown={onTrackPointerDown}
        style={{
          position: 'relative',
          height: 3,
          background: 'var(--chrome-track)',
          borderRadius: 2,
          cursor: 'pointer',
          touchAction: 'none',
        }}
      >
        {/* Thumb */}
        <div
          ref={thumbRef}
          onPointerDown={onThumbPointerDown}
          style={{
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
          }}
        />
      </div>
    </div>
  )
}
