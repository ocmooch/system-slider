'use client'

import { useRef, useEffect } from 'react'
import { STAR_LAYERS } from '@/app/constants'
import { useTuning } from '@/app/hooks/useTuning'

interface Props {
  scrollOffsetRef: React.MutableRefObject<number>
}

export default function StarField({ scrollOffsetRef }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const tuning    = useTuning()

  // Refs let the RAF loop read the latest tuning values without restarting.
  const speedsRef    = useRef(tuning.starLayerSpeeds)
  const radiiRef     = useRef(tuning.starRadii)
  const opacitiesRef = useRef(tuning.starOpacities)
  const countRef     = useRef(tuning.starCount)
  const needsReinitRef = useRef(false)

  useEffect(() => { speedsRef.current    = tuning.starLayerSpeeds },   [tuning.starLayerSpeeds])
  useEffect(() => { radiiRef.current     = tuning.starRadii },         [tuning.starRadii])
  useEffect(() => { opacitiesRef.current = tuning.starOpacities },     [tuning.starOpacities])
  useEffect(() => {
    countRef.current     = tuning.starCount
    needsReinitRef.current = true
  }, [tuning.starCount])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    type Star = { x: number; y: number }
    let layers: Star[][] = []

    function initStars() {
      layers = Array.from({ length: STAR_LAYERS }, (_, li) =>
        Array.from({ length: countRef.current[li] }, () => ({
          x: Math.random() * canvas!.width,
          y: Math.random() * canvas!.height,
        }))
      )
    }

    function resize() {
      canvas!.width  = window.innerWidth
      canvas!.height = window.innerHeight
      initStars()
    }

    resize()

    let prevOffset = scrollOffsetRef.current
    let rafId: number
    let lastTs = 0

    function tick(ts: number) {
      // Cap dt to avoid large jumps after tab switch
      const dt = lastTs ? Math.min((ts - lastTs) / 1000, 0.05) : 0.016
      lastTs = ts

      if (needsReinitRef.current) {
        initStars()
        needsReinitRef.current = false
      }

      const currentOffset = scrollOffsetRef.current
      // delta: how far scroll moved this frame
      // star.x -= delta * mult: rightward scroll (positive delta) moves stars left,
      // matching useSliderScroll's translateX(-position) direction
      const delta = currentOffset - prevOffset
      prevOffset = currentOffset

      ctx!.clearRect(0, 0, canvas!.width, canvas!.height)

      for (let li = 0; li < STAR_LAYERS; li++) {
        if (!layers[li]) continue
        const mult = speedsRef.current[li]
        const r    = radiiRef.current[li]
        // One path per layer — one fill() call vs. N fill() calls per star
        ctx!.beginPath()
        for (const star of layers[li]) {
          star.x -= delta * mult
          if (star.x < 0)             star.x += canvas!.width
          if (star.x > canvas!.width) star.x -= canvas!.width
          // moveTo arc start prevents implicit connecting line between stars
          ctx!.moveTo(star.x + r, star.y)
          ctx!.arc(star.x, star.y, r, 0, Math.PI * 2)
        }
        ctx!.fillStyle = `rgba(255,255,255,${opacitiesRef.current[li]})`
        ctx!.fill()
      }

      void dt  // dt available for future frame-rate-based effects
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)

    let resizeTimer: ReturnType<typeof setTimeout>
    const onResize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(resize, 150)
    }
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(rafId)
      clearTimeout(resizeTimer)
      window.removeEventListener('resize', onResize)
    }
  }, []) // empty deps — RAF starts once on mount; tuning is read via refs

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        inset: 0,
        // No z-index: DOM order places canvas behind subsequent siblings (the entry track).
        // z-index: -1 would render it below the parent's background fill — invisible.
        pointerEvents: 'none',
      }}
    />
  )
}
