'use client'

import { useRef, useState, useCallback, useEffect } from 'react'
import {
  DRAG_FRICTION, SNAP_LERP, CHROME_LERP, VELOCITY_CAP, DRAG_THRESHOLD,
  SCALE_FALLOFF, OPACITY_FALLOFF,
  ENTRY_STRIDE, ENTRY_STRIDE_PORTRAIT,
} from '@/app/constants'

type Mode = 'idle' | 'momentum' | 'lerp'

interface Options {
  entryCount: number
  initialIndex?: number
  portrait?: boolean
  onSnap?: (index: number) => void
}

export interface SliderScrollResult {
  snappedIndex: number
  scrollIdle: boolean
  trackRef: React.RefObject<HTMLDivElement | null>
  chromeThumbRef: React.RefObject<HTMLDivElement | null>
  chromeTrackRef: React.RefObject<HTMLDivElement | null>
  stageRef: React.RefObject<HTMLDivElement | null>
  stageHandlers: Pick<
    React.HTMLAttributes<HTMLDivElement>,
    'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel' | 'onWheel'
  >
  onThumbPointerDown: (e: React.PointerEvent) => void
  onTrackPointerDown: (e: React.PointerEvent) => void
  snapTo: (index: number) => void
  scrollOffsetRef: React.MutableRefObject<number>
  refreshProximity: () => void
}

export function useSliderScroll({
  entryCount,
  initialIndex = 0,
  portrait = false,
  onSnap,
}: Options): SliderScrollResult {
  const stride = portrait ? ENTRY_STRIDE_PORTRAIT : ENTRY_STRIDE

  // All scroll state in refs — no re-renders per frame
  const position = useRef(0)
  const velocity = useRef(0)
  const mode = useRef<Mode>('idle')
  const targetIndex = useRef(0)
  const rafId = useRef<number | null>(null)

  // Drag state
  const isDragging = useRef(false)
  const hasDragged = useRef(false)
  const dragStartAxis = useRef(0)
  const dragStartPos = useRef(0)
  const lastAxis = useRef(0)

  // Chrome drag state
  const isChromeDragging = useRef(false)
  const chromeDragStartX = useRef(0)
  const chromeDragStartPos = useRef(0)
  const chromePosRef = useRef(0)

  // Pointer timing for time-normalized velocity
  const lastPointerTime = useRef(0)

  // DOM refs
  const trackRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const chromeThumbRef = useRef<HTMLDivElement | null>(null)
  const chromeTrackRef = useRef<HTMLDivElement | null>(null)

  // Only snapped index goes into React state (triggers re-renders)
  const [snappedIndex, setSnappedIndex] = useState(0)
  const snappedIndexRef = useRef(0)

  // scrollIdle: true when no movement in progress; flips on movement boundaries
  const [scrollIdle, setScrollIdle] = useState(true)
  const scrollIdleRef = useRef(true)
  const markMoving = useCallback(() => {
    if (scrollIdleRef.current) {
      scrollIdleRef.current = false
      setScrollIdle(false)
    }
  }, [])
  const markIdle = useCallback(() => {
    if (!scrollIdleRef.current) {
      scrollIdleRef.current = true
      setScrollIdle(true)
    }
  }, [])

  const maxPosition = useCallback(() => Math.max(0, (entryCount - 1) * stride), [entryCount, stride])

  const writeTransform = useCallback(() => {
    if (trackRef.current) {
      const axis = portrait ? 'Y' : 'X'
      trackRef.current.style.transform = `translate${axis}(${-position.current}px)`

      // Write proximity custom properties every frame — disjoint from FLIP's --flip-dx surface
      const fractionalIndex = position.current / stride
      const children = trackRef.current.children
      for (let i = 0; i < children.length; i++) {
        const el = children[i] as HTMLElement
        const dist = Math.abs(fractionalIndex - i)
        el.style.setProperty('--proximity-scale', Math.max(0.4, 1 - dist * SCALE_FALLOFF).toFixed(4))
        el.style.setProperty('--proximity-opacity', Math.max(0.2, 1 - dist * OPACITY_FALLOFF).toFixed(4))
      }
    }
    if (chromeThumbRef.current && chromeTrackRef.current) {
      const max = maxPosition()
      const targetRatio = max > 0 ? position.current / max : 0
      chromePosRef.current += (targetRatio - chromePosRef.current) * CHROME_LERP
      if (portrait) {
        const trackH = chromeTrackRef.current.offsetHeight
        const thumbH = chromeThumbRef.current.offsetHeight
        chromeThumbRef.current.style.top = `${chromePosRef.current * (trackH - thumbH)}px`
      } else {
        const trackW = chromeTrackRef.current.offsetWidth
        const thumbW = chromeThumbRef.current.offsetWidth
        chromeThumbRef.current.style.left = `${chromePosRef.current * (trackW - thumbW)}px`
      }
    }
  }, [portrait, maxPosition, stride])

  const startRAF = useCallback(() => {
    if (rafId.current !== null) return
    function tick() {
      if (mode.current === 'momentum') {
        velocity.current *= DRAG_FRICTION
        position.current += velocity.current
        position.current = Math.max(0, Math.min(position.current, maxPosition()))

        if (Math.abs(velocity.current) < 0.5) {
          targetIndex.current = Math.round(position.current / stride)
          targetIndex.current = Math.max(0, Math.min(targetIndex.current, entryCount - 1))
          mode.current = 'lerp'
        }
      } else if (mode.current === 'lerp') {
        const target = targetIndex.current * stride
        const delta = target - position.current
        position.current += delta * SNAP_LERP

        if (Math.abs(delta) < 0.5) {
          position.current = target
          const snapped = targetIndex.current
          mode.current = 'idle'
          if (snappedIndexRef.current !== snapped) {
            snappedIndexRef.current = snapped
            setSnappedIndex(snapped)
            onSnap?.(snapped)
          }
          markIdle()
        }
      }

      writeTransform()

      if (mode.current !== 'idle') {
        rafId.current = requestAnimationFrame(tick)
      } else {
        rafId.current = null
      }
    }
    rafId.current = requestAnimationFrame(tick)
  }, [stride, entryCount, maxPosition, writeTransform, onSnap, markIdle])

  const snapTo = useCallback((index: number) => {
    targetIndex.current = Math.max(0, Math.min(index, entryCount - 1))
    mode.current = 'lerp'
    markMoving()
    startRAF()
  }, [entryCount, startRAF, markMoving])

  // Cleanup RAF on unmount
  useEffect(() => () => { if (rafId.current !== null) cancelAnimationFrame(rafId.current) }, [])

  // When entryCount changes (new spectrum loaded), reset position to initialIndex
  const initialIndexRef = useRef(initialIndex)
  initialIndexRef.current = initialIndex
  useEffect(() => {
    if (entryCount === 0) return
    const start = initialIndexRef.current
    const clamped = Math.max(0, Math.min(start, entryCount - 1))
    position.current = clamped * stride
    targetIndex.current = clamped
    snappedIndexRef.current = clamped
    chromePosRef.current = entryCount > 1 ? clamped / (entryCount - 1) : 0
    setSnappedIndex(clamped)
    writeTransform()
  }, [entryCount, stride, writeTransform])

  // ── Stage pointer handlers ────────────────────────────────────────────────

  const axis = (e: React.PointerEvent | React.WheelEvent) =>
    portrait ? (e as React.PointerEvent).clientY : (e as React.PointerEvent).clientX

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if (isChromeDragging.current) return
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    isDragging.current = true
    hasDragged.current = false
    dragStartAxis.current = portrait ? e.clientY : e.clientX
    dragStartPos.current = position.current
    lastAxis.current = dragStartAxis.current
    lastPointerTime.current = e.timeStamp
    velocity.current = 0
    // Cancel any in-progress animation
    if (rafId.current !== null) {
      cancelAnimationFrame(rafId.current)
      rafId.current = null
    }
    mode.current = 'idle'
  }, [portrait])

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDragging.current) return
    const currentAxis = portrait ? e.clientY : e.clientX
    const delta = currentAxis - dragStartAxis.current

    if (!hasDragged.current && Math.abs(delta) >= DRAG_THRESHOLD) {
      hasDragged.current = true
      // Absorb threshold offset: adjust dragStartPos so position snaps to pointer immediately
      dragStartPos.current = position.current + delta
      markMoving()
    }
    if (!hasDragged.current) return

    // Time-normalized velocity, sign inverted to match position direction
    const dt = e.timeStamp - lastPointerTime.current
    if (dt > 0) velocity.current = -(currentAxis - lastAxis.current) / dt * 16
    lastAxis.current = currentAxis
    lastPointerTime.current = e.timeStamp

    position.current = Math.max(0, Math.min(dragStartPos.current - delta, maxPosition()))
    writeTransform()
  }, [portrait, maxPosition, writeTransform, markMoving])

  const onPointerUp = useCallback((e: React.PointerEvent) => {
    if (!isDragging.current) return
    isDragging.current = false

    if (!hasDragged.current) {
      // Tap on a non-active card navigates; tap on the active card is a no-op
      // (facts visibility is now derived from scroll-idle state, not user toggle).
      if (stageRef.current) {
        const stageRect = stageRef.current.getBoundingClientRect()
        const tapAxis = portrait ? e.clientY : e.clientX
        const stageAxisStart = portrait ? stageRect.top : stageRect.left
        const stageAxisSize = portrait ? stageRect.height : stageRect.width
        const tapOffset = tapAxis - stageAxisStart - stageAxisSize / 2 + position.current
        const tappedIndex = Math.max(0, Math.min(Math.round(tapOffset / stride), entryCount - 1))

        if (tappedIndex !== snappedIndexRef.current) {
          snapTo(tappedIndex)
        }
      }
      return
    }

    // Clamp and threshold-gate momentum (matches spike onPointerUp behavior)
    velocity.current = Math.max(-VELOCITY_CAP, Math.min(VELOCITY_CAP, velocity.current))
    if (Math.abs(velocity.current) > 1) {
      mode.current = 'momentum'
    } else {
      velocity.current = 0
      mode.current = 'lerp'
    }
    startRAF()
  }, [portrait, stride, entryCount, snapTo, startRAF])

  const onPointerCancel = useCallback((e: React.PointerEvent) => {
    if (!isDragging.current) return
    isDragging.current = false
    mode.current = 'momentum'
    startRAF()
  }, [startRAF])

  const onWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault()
    const delta = portrait ? e.deltaY : e.deltaX || e.deltaY
    const direction = delta > 0 ? 1 : -1
    const next = Math.max(0, Math.min(targetIndex.current + direction, entryCount - 1))
    targetIndex.current = next
    mode.current = 'lerp'
    markMoving()
    startRAF()
  }, [portrait, entryCount, startRAF, markMoving])

  // ── Chrome track tap-to-navigate ─────────────────────────────────────────

  const onTrackPointerDown = useCallback((e: React.PointerEvent) => {
    if (e.target === chromeThumbRef.current) return   // thumb handles its own events
    if (!chromeTrackRef.current || !chromeThumbRef.current) return
    const rect = chromeTrackRef.current.getBoundingClientRect()
    if (portrait) {
      const thumbH = chromeThumbRef.current.offsetHeight
      const usable = rect.height - thumbH
      if (usable <= 0) return
      const ratio = Math.max(0, Math.min(1, (e.clientY - rect.top - thumbH / 2) / usable))
      snapTo(Math.round(ratio * (entryCount - 1)))
    } else {
      const thumbW = chromeThumbRef.current.offsetWidth
      const usable = rect.width - thumbW
      if (usable <= 0) return
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left - thumbW / 2) / usable))
      snapTo(Math.round(ratio * (entryCount - 1)))
    }
  }, [portrait, entryCount, snapTo])

  // ── Chrome thumb handlers ─────────────────────────────────────────────────

  const onThumbPointerDown = useCallback((e: React.PointerEvent) => {
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    isChromeDragging.current = true
    chromeDragStartX.current = portrait ? e.clientY : e.clientX
    chromeDragStartPos.current = position.current
    if (rafId.current !== null) {
      cancelAnimationFrame(rafId.current)
      rafId.current = null
    }
    mode.current = 'idle'
    let firedMoveStart = false

    const onMove = (ev: PointerEvent) => {
      if (!isChromeDragging.current) return
      if (!chromeTrackRef.current || !chromeThumbRef.current) return
      const trackSize = portrait
        ? chromeTrackRef.current.offsetHeight
        : chromeTrackRef.current.offsetWidth
      const thumbSize = portrait
        ? chromeThumbRef.current.offsetHeight
        : chromeThumbRef.current.offsetWidth
      const usable = trackSize - thumbSize
      if (usable <= 0) return
      const dCoord = (portrait ? ev.clientY : ev.clientX) - chromeDragStartX.current
      if (!firedMoveStart && Math.abs(dCoord) > 0) {
        firedMoveStart = true
        markMoving()
      }
      const newRatio = Math.max(0, Math.min(1, chromeDragStartPos.current / maxPosition() + dCoord / usable))
      position.current = newRatio * maxPosition()
      targetIndex.current = Math.round(position.current / stride)
      targetIndex.current = Math.max(0, Math.min(targetIndex.current, entryCount - 1))
      writeTransform()
    }

    const onUp = () => {
      isChromeDragging.current = false
      mode.current = 'lerp'
      startRAF()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }, [portrait, stride, entryCount, maxPosition, writeTransform, startRAF, markMoving])

  return {
    snappedIndex,
    scrollIdle,
    trackRef,
    chromeThumbRef,
    chromeTrackRef,
    stageRef,
    stageHandlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onWheel },
    onThumbPointerDown,
    onTrackPointerDown,
    snapTo,
    scrollOffsetRef: position,
    refreshProximity: writeTransform,
  }
}
