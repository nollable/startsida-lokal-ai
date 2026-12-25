import { useEffect, useRef } from 'react'
import { addToTicker } from '../lib/ticker'
import { createWeatherLayer } from '../lib/weatherLayer'
import { approachScene, type WeatherScene } from '../lib/weatherScene'

type Props = {
  scene: WeatherScene
}

const MAX_DPR = 1.5

// Genomskinlig canvas mellan temats bakgrund och rutorna. Ritandet ligger i
// lib/weatherLayer.ts. Vilar helt när det är uppehåll.
export function WeatherLayer({ scene }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const targetRef = useRef(scene)
  const wakeRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const layer = createWeatherLayer()
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let current = targetRef.current
    let stop: (() => void) | null = null

    const tick = (dt: number): boolean => {
      const target = targetRef.current
      current = approachScene(current, target, dt)
      const showing = layer.frame(ctx, current, dt)
      const coming = Math.max(target.rain, target.snow, target.fog, target.thunder) > 0
      if (showing || coming) return true
      stop = null
      return false
    }

    const wake = () => {
      if (!motion.matches) stop ??= addToTicker(tick)
    }

    // Den som stängt av rörelse i systemet får inget fallande väder
    const onMotion = () => {
      if (!motion.matches) return wake()
      stop?.()
      stop = null
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
      canvas.width = Math.round(window.innerWidth * dpr)
      canvas.height = Math.round(window.innerHeight * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      layer.resize(window.innerWidth, window.innerHeight)
    }

    wakeRef.current = wake
    resize()
    wake()

    window.addEventListener('resize', resize)
    motion.addEventListener('change', onMotion)
    return () => {
      stop?.()
      wakeRef.current = null
      window.removeEventListener('resize', resize)
      motion.removeEventListener('change', onMotion)
    }
  }, [])

  useEffect(() => {
    targetRef.current = scene
    wakeRef.current?.()
  }, [scene])

  return <canvas ref={canvasRef} className="weather-background" aria-hidden="true" />
}
