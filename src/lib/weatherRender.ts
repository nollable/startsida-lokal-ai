// Sätter ihop vädertemats bild på en 2D-canvas. Delarna ligger i weatherArt/:
// sky (himmel, sol, måne), clouds, land (kullar, granar, stuga, dimma),
// precipitation (regn, snö) och effects (åska, vind).
// Allt ritas i CSS-pixlar. Här finns inget React och ingen egen loop,
// komponenten anropar frame() varje bildruta.

import type { Calendar } from './season'
import type { WeatherScene } from './weatherScene'
import { clamp01, rand, skyColors, smooth } from './weatherArt/color'
import { drawClouds, makeClouds } from './weatherArt/clouds'
import { drawFlash, drawWind, makeFlash, makeWind, type Flash } from './weatherArt/effects'
import { drawLand, makeLand } from './weatherArt/land'
import { drawPrecipitation, makePrecipitation } from './weatherArt/precipitation'
import {
  drawFlock,
  drawMeteor,
  drawMoon,
  drawMoonThroughClouds,
  drawRainbow,
  drawSky,
  drawStars,
  drawSun,
  makeFlock,
  makeMeteor,
  makeStars,
  starVisibility,
  type Flock,
  type Meteor,
} from './weatherArt/sky'

export type Renderer = {
  resize: (w: number, h: number) => void
  frame: (ctx: CanvasRenderingContext2D, scene: WeatherScene, dt: number, moving: boolean, calendar: Calendar) => void
}

const GUST_BOOST = 0.8 // hur mycket en by lägger på vinden
const FLASH_WAIT = [4, 12] as const // sekunder mellan blixtar vid thunder = 1
const SNOW_SETTLE = 0.05 // snötäckets tillväxt per sekund vid fullt snöfall
const SNOW_MELT = 0.05

export function createRenderer(): Renderer {
  let w = 0
  let h = 0
  let time = 0
  let cover = -1 // snötäcket 0–1, -1 = inte satt än

  const clouds = makeClouds()
  const land = makeLand()
  const stars = makeStars()
  const wet = makePrecipitation()
  const windArt = makeWind()

  let flash: Flash | null = null
  let flashIn = rand(1.5, 5)
  let meteor: Meteor | null = null
  let meteorIn = rand(6, 20)
  let flock: Flock | null = null
  let flockIn = rand(3, 12)

  // Byar: en i taget, 1–3 s lång, med paus emellan
  const gust = { t: 0, dur: 0, amp: 0, wait: rand(0.5, 2) }
  function gustPulse(dt: number): number {
    if (gust.dur > 0) {
      gust.t += dt
      if (gust.t < gust.dur) return gust.amp * Math.sin((Math.PI * gust.t) / gust.dur) ** 2
      gust.dur = 0
      gust.wait = rand(0.5, 3)
    }
    gust.wait -= dt
    if (gust.wait <= 0) {
      gust.t = 0
      gust.dur = rand(1, 3)
      gust.amp = rand(0.5, 1)
    }
    return 0
  }

  // Snön lägger sig sakta och smälter bort när det slutat snöa.
  // En ny flik börjar med ett täcke som passar vädret
  function updateCover(scene: WeatherScene, dt: number, moving: boolean): void {
    const goal = clamp01(scene.snow * 2.5) * (1 - scene.rain * 0.6)
    if (cover < 0 || !moving) cover = goal * 0.75
    if (moving) cover = goal > cover ? Math.min(goal, cover + SNOW_SETTLE * (0.4 + scene.snow) * dt) : Math.max(goal, cover - SNOW_MELT * dt)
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

    frame(ctx, scene, step, moving, calendar) {
      if (w === 0 || h === 0) return
      const dt = moving ? step : 0
      time += dt
      updateCover(scene, dt, moving)
      const wind = clamp01(scene.wind) + (moving ? gustPulse(dt) * scene.gust * GUST_BOOST : 0)
      const sky = skyColors(scene)

      drawSky(ctx, w, h, sky.top, sky.horizon)

      const starry = starVisibility(scene)
      if (starry > 0.01) {
        drawStars(ctx, w, h, stars, starry, time)
        meteorIn -= dt
        if (meteorIn <= 0) {
          meteor = makeMeteor()
          meteorIn = rand(12, 40)
        }
        if (meteor) {
          meteor.t += dt / 0.9
          if (meteor.t < 1) drawMeteor(ctx, w, h, meteor, starry)
          else meteor = null
        }
      }
      drawMoon(ctx, w, h, scene)
      drawSun(ctx, w, h, scene, time)
      drawRainbow(ctx, w, h, scene)

      drawClouds(ctx, w, h, clouds, scene, sky, dt, wind, time)
      drawMoonThroughClouds(ctx, w, h, scene)

      // Fåglar i fint väder på dagen
      const nice = smooth(0.75, 0.5, scene.cloud) * smooth(0.4, 0.1, scene.night) * (1 - clamp01((scene.rain + scene.snow + scene.fog) * 5))
      flockIn -= dt * nice
      if (flockIn <= 0) {
        flock = makeFlock()
        flockIn = rand(35, 70)
      }
      if (flock) {
        flock.x += (flock.speed + wind * 0.03) * dt
        if (flock.x < 1.15) drawFlock(ctx, w, h, flock, nice, time)
        else flock = null
      }

      if (moving) {
        if (scene.thunder > 0.05) flashIn -= dt * scene.thunder
        if (flashIn <= 0) {
          flash = makeFlash()
          flashIn = rand(FLASH_WAIT[0], FLASH_WAIT[1])
        }
        if (flash && !drawFlash(ctx, w, h, flash, dt)) flash = null
      }

      drawLand(ctx, w, h, land, scene, sky.horizon, cover, dt, wind, time, calendar)

      // Inget regn, ingen snö och inga vindslingor när rörelse är avstängd
      if (moving) {
        drawPrecipitation(ctx, w, h, wet, clamp01(scene.rain), clamp01(scene.snow), cover, scene.night, dt, wind)
        drawWind(ctx, w, h, windArt, wind, scene.snow, scene.night, dt, time)
      }

      // Mörk ton så att klocka och rutor syns, starkare när himlen är ljus
      ctx.fillStyle = `rgba(8, 14, 30, ${0.3 - scene.night * 0.2})`
      ctx.fillRect(0, 0, w, h)
    },
  }
}
