import { useEffect, useRef } from 'react'
import { calendarAt } from '../lib/season'
import { createRenderer } from '../lib/weatherRender'
import { approachScene, type WeatherScene } from '../lib/weatherScene'

type Props = {
  scene: WeatherScene
  date: number // styr årstid och högtider
}

const MAX_DPR = 1.5

// Fullskärms-canvas bakom allt. Komponenten håller canvasen, loopen och den aktuella
// scenen som glider mot målet. Själva ritandet ligger i lib/weatherRender.ts.
export function WeatherBackground({ scene, date }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const targetRef = useRef(scene)
  const calendarRef = useRef(calendarAt(date))
  const redrawRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const renderer = createRenderer()
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let current = targetRef.current // första renderingen: aktuell = mål
    let raf = 0
    let last = 0

    // Stillbild: himmel + moln, inga partiklar
    const drawStill = () => {
      current = targetRef.current
      renderer.frame(ctx, current, 0, false, calendarRef.current)
    }

    const frame = (time: number) => {
      raf = requestAnimationFrame(frame)
      const dt = last ? Math.min((time - last) / 1000, 0.1) : 0
      last = time
      current = approachScene(current, targetRef.current, dt)
      renderer.frame(ctx, current, dt, true, calendarRef.current)
    }

    const start = () => {
      if (raf || document.hidden || motion.matches) return
      last = 0
      raf = requestAnimationFrame(frame)
    }

    const stop = () => {
      cancelAnimationFrame(raf)
      raf = 0
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
      canvas.width = Math.round(window.innerWidth * dpr)
      canvas.height = Math.round(window.innerHeight * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      renderer.resize(window.innerWidth, window.innerHeight)
      if (motion.matches) drawStill()
    }

    const onVisibility = () => (document.hidden ? stop() : start())
    const onMotion = () => {
      stop()
      if (motion.matches) drawStill()
      else start()
    }

    redrawRef.current = () => {
      if (motion.matches) drawStill()
    }

    resize()
    if (motion.matches) drawStill()
    else start()

    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', onVisibility)
    motion.addEventListener('change', onMotion)
    return () => {
      stop()
      redrawRef.current = null
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVisibility)
      motion.removeEventListener('change', onMotion)
    }
  }, [])

  useEffect(() => {
    targetRef.current = scene
    calendarRef.current = calendarAt(date)
    redrawRef.current?.()
  }, [scene, date])

  return <canvas ref={canvasRef} className="weather-background" aria-hidden="true" />
}
