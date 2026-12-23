import { useEffect, useRef } from 'react'
import { createTileWeather, TILE_PAD } from '../lib/tileWeather'
import { addToTicker } from '../lib/ticker'
import { approachScene, type WeatherScene } from '../lib/weatherScene'

type Props = {
  scene: WeatherScene
}

// Vädret på en ruta: en canvas som ligger i loggrutan och sticker ut lite utanför den.
// Den följer med när rutan lyfts, eftersom den ligger inuti. Ritandet sker i lib/tileWeather.ts
export function TileWeather({ scene }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const targetRef = useRef(scene)
  const wakeRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const logo = canvas?.parentElement
    const tile = logo?.parentElement
    const ctx = canvas?.getContext('2d')
    if (!canvas || !logo || !tile || !ctx) return

    const art = createTileWeather()
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let current = targetRef.current
    let stop: (() => void) | null = null

    // Ritar tills inget rör sig längre, sedan vilar rutan tills vädret ändras
    const tick = (dt: number): boolean => {
      const target = targetRef.current
      current = motion.matches ? target : approachScene(current, target, dt)
      const gliding = Math.abs(current.dayTime - target.dayTime) > 0.02 || Math.abs(current.cloud - target.cloud) > 0.01 ||
        Math.abs(current.fog - target.fog) > 0.01 || Math.abs(current.rain - target.rain) > 0.01 ||
        Math.abs(current.snow - target.snow) > 0.01
      const moving = art.frame(ctx, current, dt, !motion.matches)
      if (moving || (gliding && !motion.matches)) return true
      stop = null
      return false
    }
    const wake = () => {
      stop ??= addToTicker(tick)
    }
    wakeRef.current = wake

    const resize = () => {
      const w = logo.clientWidth
      const h = logo.clientHeight
      if (!w || !h) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round((w + TILE_PAD.side * 2) * dpr)
      canvas.height = Math.round((h + TILE_PAD.top + TILE_PAD.bottom) * dpr)
      canvas.style.width = `${w + TILE_PAD.side * 2}px`
      canvas.style.height = `${h + TILE_PAD.top + TILE_PAD.bottom}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      art.resize(w, h, parseFloat(getComputedStyle(logo).borderTopLeftRadius) || 0, dpr)
      wake()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(logo)

    const onEnter = (e: PointerEvent) => {
      if (motion.matches) return
      art.shake(e.clientX - logo.getBoundingClientRect().left)
      wake()
    }
    tile.addEventListener('pointerenter', onEnter)
    motion.addEventListener('change', wake)

    return () => {
      stop?.()
      stop = null
      wakeRef.current = null
      observer.disconnect()
      tile.removeEventListener('pointerenter', onEnter)
      motion.removeEventListener('change', wake)
    }
  }, [])

  useEffect(() => {
    targetRef.current = scene
    wakeRef.current?.()
  }, [scene])

  return (
    <canvas
      ref={canvasRef}
      className="tile-weather"
      style={{ top: -TILE_PAD.top, left: -TILE_PAD.side }}
      aria-hidden="true"
    />
  )
}
