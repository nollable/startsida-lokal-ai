// Marken längst ner: kullar, granar som vajar, en stuga med rök ur skorstenen och dimbankar.

import type { Calendar } from '../season'
import type { WeatherScene } from '../weatherScene'
import { drawAnimals } from './animals'
import { clamp01, css, mix, rand, twilight, type RGB } from './color'
import { drawLeafTree, makeLeafTrees, type LeafTree } from './foliage'
import { drawHolidays, type Stage } from './holidays'
import { drawSurprise } from './surprise'

type Ctx = CanvasRenderingContext2D
type Tree = { x: number; size: number; phase: number; back: boolean }
type Smoke = { x: number; y: number; t: number; drift: number }
type Bank = { x: number; y: number; size: number; speed: number; front: boolean }

export type Land = { trees: Tree[]; leafTrees: LeafTree[]; animalStart: number; smoke: Smoke[]; smokeIn: number; banks: Bank[]; fog: HTMLCanvasElement; fogKey: string }

const COTTAGE_X = 0.195
const SMOKE_SECONDS = 6
const TAU = Math.PI * 2

function fogSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 128
  const ctx = c.getContext('2d')
  if (!ctx) return c
  ctx.scale(1, 0.25)
  for (const [x, y, r] of [[256, 256, 256], [150, 300, 150], [370, 220, 142]]) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, 'rgba(255, 255, 255, 0.6)')
    g.addColorStop(0.5, 'rgba(255, 255, 255, 0.3)')
    g.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  return c
}

export function makeLand(): Land {
  const trees: Tree[] = []
  for (let i = 0; i < 34; i++) {
    trees.push({ x: (i + rand(0, 0.9)) / 34, size: rand(0.032, 0.055), phase: rand(0, TAU), back: true })
  }
  // De främre granarna står i dungar och lämnar plats åt stugan
  for (const [from, to, n] of [[0.01, 0.15, 7], [0.235, 0.33, 4], [0.6, 0.72, 5], [0.93, 1, 3]]) {
    for (let i = 0; i < n; i++) {
      trees.push({ x: from + ((i + rand(0.1, 0.9)) / n) * (to - from), size: rand(0.055, 0.1), phase: rand(0, TAU), back: false })
    }
  }
  const banks = Array.from({ length: 14 }, (_, i) => ({
    x: rand(-0.3, 1.3),
    y: i % 2 ? rand(0.84, 0.97) : rand(0.45, 0.86),
    size: rand(0.5, 0.9),
    speed: rand(0.006, 0.014) * (i % 3 ? 1 : -1),
    front: i % 2 === 1,
  }))
  return { trees, leafTrees: makeLeafTrees(), animalStart: rand(0, 600), smoke: [], smokeIn: 0, banks, fog: fogSprite(), fogKey: '' }
}

// Markens höjd vid x (andel av bredden), i andel av skärmhöjden
export function groundAt(x: number, cover: number): number {
  return 0.925 + 0.016 * Math.sin(x * 7 + 0.6) + 0.009 * Math.sin(x * 17 + 2) - cover * 0.014
}

function backAt(x: number): number {
  return 0.885 + 0.024 * Math.sin(x * 5 + 2.4) + 0.012 * Math.sin(x * 13)
}

function hill(ctx: Ctx, w: number, h: number, at: (x: number) => number, color: string): void {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, h)
  for (let i = 0; i <= 60; i++) ctx.lineTo((i / 60) * w, at(i / 60) * h)
  ctx.lineTo(w, h)
  ctx.fill()
}

// Gran i tre våningar. Toppen böjs mest av vinden
function drawTree(ctx: Ctx, x: number, y: number, s: number, bend: number, body: RGB, snow: RGB, cover: number): void {
  const at = (k: number): number => bend * k * k * s // sidoförskjutning på höjden k (0–1)
  ctx.fillStyle = css(mix(body, [40, 26, 20], 0.5))
  ctx.fillRect(x - s * 0.035, y - s * 0.12, s * 0.07, s * 0.16)
  for (const [from, to, half] of [[0.1, 0.55, 0.26], [0.35, 0.8, 0.2], [0.6, 1, 0.14]]) {
    const top = x + at(to)
    const mid = x + at(from)
    ctx.fillStyle = css(body)
    ctx.beginPath()
    ctx.moveTo(top, y - to * s)
    ctx.lineTo(mid + half * s, y - from * s)
    ctx.quadraticCurveTo(mid, y - (from - 0.05) * s, mid - half * s, y - from * s)
    ctx.fill()
    if (cover > 0.02) {
      // Snö på varje våning
      const d = from + (to - from) * 0.45
      ctx.fillStyle = css(snow, Math.min(cover, 0.95))
      ctx.beginPath()
      ctx.moveTo(top, y - to * s)
      ctx.lineTo(x + at(d) + half * s * 0.57, y - d * s)
      ctx.quadraticCurveTo(x + at(d) + half * s * 0.2, y - (d + 0.09) * s, x + at(d), y - (d - 0.03) * s)
      ctx.quadraticCurveTo(x + at(d) - half * s * 0.3, y - (d + 0.09) * s, x + at(d) - half * s * 0.57, y - d * s)
      ctx.fill()
    }
  }
}

function drawCottage(ctx: Ctx, x: number, y: number, s: number, dark: number, snow: RGB, cover: number, time: number): void {
  const wall = mix([172, 58, 46], [58, 28, 40], dark)
  const trim = mix([240, 236, 226], [116, 122, 146], dark)
  const roof = mix([70, 66, 74], [24, 27, 42], dark)
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = css(mix(roof, wall, 0.4))
  ctx.fillRect(s * 0.24, -s * 1.12, s * 0.15, s * 0.4) // skorsten
  ctx.fillStyle = css(wall)
  ctx.fillRect(-s * 0.6, -s * 0.55, s * 1.2, s * 0.65)
  ctx.fillStyle = css(trim)
  ctx.fillRect(-s * 0.6, -s * 0.55, s * 0.06, s * 0.65)
  ctx.fillRect(s * 0.54, -s * 0.55, s * 0.06, s * 0.65)
  // Tak
  ctx.fillStyle = css(roof)
  ctx.beginPath()
  ctx.moveTo(-s * 0.74, -s * 0.5)
  ctx.lineTo(-s * 0.5, -s * 0.98)
  ctx.lineTo(s * 0.5, -s * 0.98)
  ctx.lineTo(s * 0.74, -s * 0.5)
  ctx.fill()
  if (cover > 0.02) {
    ctx.fillStyle = css(snow, Math.min(cover, 0.97))
    ctx.beginPath()
    ctx.moveTo(-s * 0.68, -s * 0.62)
    ctx.lineTo(-s * 0.5, -s * 1.03)
    ctx.lineTo(s * 0.5, -s * 1.03)
    ctx.lineTo(s * 0.68, -s * 0.62)
    ctx.quadraticCurveTo(s * 0.4, -s * 0.54, s * 0.15, -s * 0.66)
    ctx.quadraticCurveTo(-s * 0.2, -s * 0.52, -s * 0.68, -s * 0.62)
    ctx.fill()
  }
  // Dörr och fönster. Ljuset tänds när det blir mörkt
  ctx.fillStyle = css(trim)
  ctx.fillRect(-s * 0.1, -s * 0.38, s * 0.22, s * 0.48)
  const lit = clamp01(dark * 1.6 - 0.3)
  const flicker = 0.94 + 0.06 * Math.sin(time * 3.1) * Math.sin(time * 1.7)
  for (const wx of [-0.44, 0.22]) {
    ctx.fillStyle = css(trim)
    ctx.fillRect(s * wx, -s * 0.42, s * 0.24, s * 0.26)
    ctx.fillStyle = css(mix([126, 160, 186], [255, 206, 112], lit * flicker))
    ctx.fillRect(s * (wx + 0.03), -s * 0.39, s * 0.18, s * 0.2)
    ctx.fillStyle = css(trim)
    ctx.fillRect(s * (wx + 0.11), -s * 0.4, s * 0.02, s * 0.22)
  }
  if (lit > 0.01) {
    const g = ctx.createRadialGradient(0, -s * 0.25, 0, 0, -s * 0.25, s * 2)
    g.addColorStop(0, `rgba(255, 190, 90, ${0.28 * lit * flicker})`)
    g.addColorStop(1, 'rgba(255, 190, 90, 0)')
    ctx.fillStyle = g
    ctx.fillRect(-s * 2, -s * 2.25, s * 4, s * 4)
  }
  ctx.restore()
}

function fogColor(horizon: RGB, night: number): RGB {
  return mix(mix(horizon, [222, 228, 236], 0.6), [92, 104, 138], night * 0.9)
}

function drawBanks(ctx: Ctx, w: number, h: number, land: Land, fog: number, front: boolean, dt: number, wind: number): void {
  for (const b of land.banks) {
    if (b.front !== front) continue
    b.x += (b.speed + wind * 0.05) * dt
    if (b.x - b.size / 2 > 1) b.x = -b.size / 2
    if (b.x + b.size / 2 < 0) b.x = 1 + b.size / 2
    const bw = b.size * w
    const bh = h * 0.2
    ctx.globalAlpha = fog * 0.85
    ctx.drawImage(land.fog, b.x * w - bw / 2, b.y * h - bh / 2, bw, bh)
  }
  ctx.globalAlpha = 1
}

// Dimspriten färgas om bara när färgen ändrats
function tintFog(land: Land, c: RGB): void {
  const sprite = land.fog
  const key = c.map((v) => Math.round(v) >> 3).join()
  if (key === land.fogKey) return
  land.fogKey = key
  const ctx = sprite.getContext('2d')
  if (!ctx) return
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalCompositeOperation = 'source-in'
  ctx.fillStyle = css(c)
  ctx.fillRect(0, 0, sprite.width, sprite.height)
}

export function drawLand(
  ctx: Ctx,
  w: number,
  h: number,
  land: Land,
  scene: WeatherScene,
  horizon: RGB,
  cover: number, // 0–1 hur mycket snö som lagt sig
  dt: number,
  wind: number,
  time: number,
  calendar: Calendar,
): void {
  const { night, fog } = scene
  const dull = scene.cloud * 0.35 * (1 - night)
  const tw = twilight(scene.dayTime) * 0.5
  const tone = (day: RGB, dark: RGB): RGB => mix(mix(mix(day, [84, 94, 108], dull), [70, 50, 78], tw), dark, night * 0.94)
  const snow = tone([232, 240, 250], [118, 134, 176])
  const back = mix(tone([92, 134, 128], [26, 36, 60]), horizon, 0.22)
  const front = tone([58, 98, 76], [15, 22, 38])
  const foggy = fogColor(horizon, night)

  const bend = (t: { x: number; phase: number }): number =>
    wind * 0.32 + Math.sin(time * (1.1 + wind * 4) + t.phase + t.x * 5) * (0.012 + wind * 0.07)

  const treesAt = (isBack: boolean, body: RGB): void => {
    for (const t of land.trees) {
      if (t.back !== isBack) continue
      const y = (isBack ? backAt(t.x) : groundAt(t.x, cover)) * h + 3
      drawTree(ctx, t.x * w, y, t.size * h, bend(t), body, mix(snow, body, isBack ? 0.35 : 0.1), cover)
    }
  }

  // Bakre kullen tonas mot dimman
  const farBody = mix(mix(back, [20, 34, 44], 0.25), foggy, fog * 0.6)
  treesAt(true, farBody)
  hill(ctx, w, h, backAt, css(mix(mix(back, snow, cover * 0.7), foggy, fog * 0.6)))
  if (fog > 0.01) {
    tintFog(land, foggy)
    // Ett dis som tätnar mot marken, under bankarna
    const g = ctx.createLinearGradient(0, h * 0.15, 0, h * 0.95)
    g.addColorStop(0, css(foggy, fog * 0.12))
    g.addColorStop(1, css(foggy, fog * 0.8))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    drawBanks(ctx, w, h, land, fog, false, dt, wind)
  }

  // Rök ur skorstenen visar vinden
  const cs = h * 0.052
  const cx = COTTAGE_X * w
  const cy = groundAt(COTTAGE_X, cover) * h
  land.smokeIn -= dt
  if (dt > 0 && land.smokeIn <= 0) {
    land.smoke.push({ x: cx + cs * 0.31, y: cy - cs * 1.12, t: 0, drift: rand(-3, 3) })
    land.smokeIn = 0.42
  }
  const smoke = mix([236, 240, 246], [104, 114, 146], night)
  land.smoke = land.smoke.filter((s) => s.t < SMOKE_SECONDS)
  for (const s of land.smoke) {
    s.t += dt
    s.x += (s.drift + wind * 170 * Math.min(1, s.t)) * dt
    s.y -= (24 - Math.min(18, wind * 22)) * dt
    const k = s.t / SMOKE_SECONDS
    ctx.fillStyle = css(smoke, 0.42 * (1 - k) * Math.min(1, s.t * 3))
    ctx.beginPath()
    ctx.arc(s.x + Math.sin(s.t * 1.6) * 3, s.y, cs * (0.08 + k * 0.42), 0, TAU)
    ctx.fill()
  }

  treesAt(false, mix(front, [8, 20, 26], 0.25))
  const shaded = (c: RGB): RGB => mix(tone(c, mix(c, [12, 18, 40], 0.75)), foggy, fog * 0.25)
  for (const t of land.leafTrees) {
    const y = groundAt(t.x, cover) * h + 3
    const light = { tone: shaded, snow, cover }
    drawLeafTree(ctx, t.x * w, y, t.size * h, bend(t), t, calendar.foliage, light, time)
  }
  hill(ctx, w, h, (x) => groundAt(x, cover), css(mix(front, snow, cover)))
  drawCottage(ctx, cx, cy, cs, clamp01(Math.max(night, tw * 0.8, scene.thunder * 0.5, fog * 0.4)), snow, cover, time)
  const ground = (x: number): number => groundAt(x, cover) * h
  const stage: Stage = { w, h, ground, cx, cy, cs, cover, wind, time, tone: shaded }
  drawHolidays(ctx, stage, calendar)
  drawAnimals(ctx, stage, land.animalStart)
  if (calendar.holidays.has('secret')) drawSurprise(ctx, stage)
  if (fog > 0.01) drawBanks(ctx, w, h, land, fog, true, dt, wind)
}
