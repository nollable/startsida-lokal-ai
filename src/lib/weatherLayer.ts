// Väder ovanpå ett vanligt tema: bara regn, snö, åska och dimma på genomskinlig
// botten. Använder samma regn, snö och blixtar som vädertemat (weatherArt/), men
// inget landskap. Hela scenen med himmel och kullar ligger i weatherRender.ts.

import type { WeatherScene } from './weatherScene'
import { clamp01, rand } from './weatherArt/color'
import { drawFlash, makeFlash, type Flash } from './weatherArt/effects'
import { drawPrecipitation, makePrecipitation, type Ground } from './weatherArt/precipitation'

export type WeatherLayer = {
  resize: (w: number, h: number) => void
  // Ritar en bildruta. false = inget väder att visa, loopen kan vila
  frame: (ctx: CanvasRenderingContext2D, scene: WeatherScene, dt: number) => boolean
}

const FLASH_WAIT = [6, 16] as const // sekunder mellan blixtar, lugnare än i vädertemat
const GUST_BOOST = 0.8
const VISIBLE = 0.01

// Här finns inga kullar: regnet plaskar längs nederkanten och snön faller ut ur bild
const FLAT: Ground = { rain: () => 0.95, snow: () => 1.03 }

type Bank = { x: number; y: number; size: number; speed: number }

// Mjuk rund dimma som sträcks ut till bankar
function fogSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  if (!ctx) return c
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(222, 230, 240, 0.5)')
  g.addColorStop(0.5, 'rgba(222, 230, 240, 0.2)')
  g.addColorStop(1, 'rgba(222, 230, 240, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return c
}

export function createWeatherLayer(): WeatherLayer {
  let w = 0
  let h = 0
  let time = 0
  let flash: Flash | null = null
  let flashIn = rand(2, 6)

  const wet = makePrecipitation()
  const fog = fogSprite()
  const banks: Bank[] = Array.from({ length: 9 }, (_, i) => ({
    x: rand(0, 1),
    y: 0.35 + (i / 9) * 0.65,
    size: rand(0.7, 1.2),
    speed: rand(0.006, 0.016) * (i % 2 ? 1 : -1),
  }))

  function drawFog(ctx: CanvasRenderingContext2D, amount: number, night: number, dt: number) {
    ctx.globalAlpha = amount * (0.75 - night * 0.3)
    for (const b of banks) {
      const half = b.size / 2
      b.x += b.speed * dt
      if (b.x > 1 + half) b.x = -half
      if (b.x < -half) b.x = 1 + half
      const height = h * 0.42
      const y = b.y * h + Math.sin(time * 0.12 + b.size * 9) * h * 0.02
      ctx.drawImage(fog, (b.x - half) * w, y - height / 2, b.size * w, height)
    }
    ctx.globalAlpha = 1
  }

  return {
    resize(nw, nh) {
      if (w > 0 && h > 0) {
        for (const p of [...wet.rain, ...wet.snow]) {
          p.x *= nw / w
          p.y *= nh / h
        }
      }
      w = nw
      h = nh
    },

    frame(ctx, scene, dt) {
      ctx.clearRect(0, 0, w, h)
      time += dt

      // Byarna kommer och går i ojämn takt
      const gust = Math.max(0, Math.sin(time * 0.7) * Math.sin(time * 0.23)) ** 2
      const wind = clamp01(scene.wind) + gust * scene.gust * GUST_BOOST

      if (scene.fog > VISIBLE) drawFog(ctx, clamp01(scene.fog), scene.night, dt)

      if (scene.thunder > 0.05) flashIn -= dt * scene.thunder
      if (flashIn <= 0) {
        flash = makeFlash()
        flashIn = rand(FLASH_WAIT[0], FLASH_WAIT[1])
      }
      if (flash && !drawFlash(ctx, w, h, flash, dt)) flash = null

      drawPrecipitation(ctx, w, h, wet, clamp01(scene.rain), clamp01(scene.snow), 0, scene.night, dt, wind, FLAT)

      return (
        [scene.fog, scene.thunder, scene.rain, scene.snow].some(n => n > VISIBLE) ||
        flash !== null ||
        wet.rain.length + wet.snow.length + wet.splashes.length > 0
      )
    },
  }
}
