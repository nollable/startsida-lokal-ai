// Illustrerade moln: runda bollar med ljus ovansida, plus ett molntäcke som sänker sig
// uppifrån när det är mulet. Formerna ritas på egna canvasar och färgas om när ljuset ändras.

import type { WeatherScene } from '../weatherScene'
import { clamp01, css, mix, rand, smooth, twilight, type RGB } from './color'

type Ctx = CanvasRenderingContext2D
type Palette = { light: RGB; mid: RGB; shadow: RGB }
type Puff = { x: number; y: number; r: number }

type Shape = {
  canvas: HTMLCanvasElement
  key: string
  depth: number // 0 nära … 1 långt bort, blandas mot himlen
  paint: (ctx: Ctx, p: Palette) => void
}

type Cloud = {
  shape: Shape
  x: number
  y: number
  size: number // bredd som andel av skärmens bredd
  speed: number
  threshold: number // syns när cloud passerar värdet
  phase: number
  flip: boolean
}

type Deck = { shape: Shape; x: number; speed: number; height: number; phase: number }

export type Clouds = { decks: Deck[]; clouds: Cloud[]; shapes: Shape[] }

const TAU = Math.PI * 2
const CLOUD_W = 560
const CLOUD_H = 280
const DECK_W = 1800
const DECK_H = 320
const REPAINTS_PER_FRAME = 2 // omfärgning sprids ut så att övergångar inte hackar

function newShape(w: number, h: number, depth: number, paint: Shape['paint']): Shape {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return { canvas, key: '', depth, paint }
}

function paintPuff(ctx: Ctx, b: Puff, p: Palette): void {
  const g = ctx.createRadialGradient(b.x - b.r * 0.25, b.y - b.r * 0.5, b.r * 0.1, b.x, b.y, b.r * 1.15)
  g.addColorStop(0, css(p.light))
  g.addColorStop(0.55, css(mix(p.light, p.mid, 0.55)))
  g.addColorStop(1, css(p.mid))
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(b.x, b.y, b.r, 0, TAU)
  ctx.fill()
}

// Klassiskt moln: bollar som står på en rundad botten
function cloudShape(depth: number): Shape {
  const base = CLOUD_H * 0.88
  const n = Math.round(rand(5, 7))
  const puffs: Puff[] = []
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n
    const r = CLOUD_H * (0.15 + 0.24 * Math.sin(Math.PI * t) ** 1.2) * rand(0.88, 1.1)
    puffs.push({ x: CLOUD_W * (0.13 + 0.74 * t), y: base - r - rand(0, 14) * Math.sin(Math.PI * t), r })
  }
  puffs.sort((a, b) => b.r - a.r) // de små framför de stora
  return newShape(CLOUD_W, CLOUD_H, depth, (ctx, p) => {
    ctx.fillStyle = css(p.mid)
    ctx.beginPath()
    ctx.roundRect(CLOUD_W * 0.09, base - CLOUD_H * 0.24, CLOUD_W * 0.82, CLOUD_H * 0.24, CLOUD_H * 0.12)
    ctx.fill()
    for (const b of puffs) paintPuff(ctx, b, p)
    const g = ctx.createLinearGradient(0, base - CLOUD_H * 0.5, 0, base)
    g.addColorStop(0, css(p.shadow, 0))
    g.addColorStop(1, css(p.shadow, 0.9))
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = g
    ctx.fillRect(0, 0, CLOUD_W, CLOUD_H)
  })
}

// Molntäcke: en remsa med bullig undersida som går att lägga kant i kant
function deckShape(depth: number): Shape {
  const puffs: Puff[] = []
  for (let row = 0; row < 3; row++) {
    const n = 14 + row
    for (let i = 0; i < n; i++) {
      const r = rand(62, 104)
      const floor = DECK_H * (1 - row * 0.24) - rand(4, 48)
      puffs.push({ x: ((i + rand(0.2, 0.8)) / n) * DECK_W, y: floor - r, r })
    }
  }
  return newShape(DECK_W, DECK_H, depth, (ctx, p) => {
    ctx.fillStyle = css(p.mid)
    ctx.fillRect(0, 0, DECK_W, DECK_H * 0.42)
    for (const b of puffs) {
      for (const dx of [-DECK_W, 0, DECK_W]) {
        const x = b.x + dx
        if (x + b.r > 0 && x - b.r < DECK_W) paintPuff(ctx, { ...b, x }, p)
      }
    }
    const g = ctx.createLinearGradient(0, 0, 0, DECK_H)
    g.addColorStop(0, css(p.shadow, 0.75))
    g.addColorStop(0.6, css(p.shadow, 0.1))
    g.addColorStop(1, css(p.shadow, 0.45))
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = g
    ctx.fillRect(0, 0, DECK_W, DECK_H)
  })
}

export function makeClouds(): Clouds {
  const clouds: Cloud[] = []
  const shapes: Shape[] = []
  // Tre djup: långt bort = smått, högt och långsamt
  const depths = [
    { depth: 0.6, y: [0.1, 0.42], size: 0.11, speed: 0.0025, n: 6 },
    { depth: 0.3, y: [0.12, 0.5], size: 0.18, speed: 0.005, n: 5 },
    { depth: 0, y: [0.2, 0.62], size: 0.26, speed: 0.009, n: 4 },
  ]
  for (const d of depths) {
    const own = [cloudShape(d.depth), cloudShape(d.depth)]
    shapes.push(...own)
    for (let i = 0; i < d.n; i++) {
      clouds.push({
        shape: own[i % 2],
        x: (i + rand(0.15, 0.85)) / d.n, // jämnt spridda så att de inte klumpar sig
        y: rand(d.y[0], d.y[1]),
        size: d.size * rand(0.8, 1.2),
        speed: d.speed * rand(0.85, 1.15),
        threshold: 0.05 + (((i * 2 + 1) % d.n) / d.n) * 0.75,
        phase: rand(0, TAU),
        flip: Math.random() < 0.5,
      })
    }
  }
  const decks: Deck[] = [
    { depth: 0.5, speed: 0.004, height: 0.34 },
    { depth: 0.22, speed: 0.008, height: 0.25 },
    { depth: 0, speed: 0.014, height: 0.16 },
  ].map((d) => ({ shape: deckShape(d.depth), x: Math.random(), speed: d.speed, height: d.height, phase: rand(0, TAU) }))
  shapes.push(...decks.map((d) => d.shape))
  return { decks, clouds, shapes }
}

// Molnens färger efter väder och tid på dygnet
function palette(scene: WeatherScene): Palette {
  const heavy = clamp01(smooth(0.6, 1, scene.cloud) * 0.6 + Math.max(scene.rain, scene.snow * 0.4) * 0.4)
  let light = mix([255, 255, 255], [196, 206, 222], heavy)
  let mid = mix([226, 236, 248], [152, 166, 190], heavy)
  let shadow = mix([172, 196, 226], [108, 122, 150], heavy)

  const tw = twilight(scene.dayTime) * (1 - heavy * 0.45)
  light = mix(light, [255, 214, 184], tw * 0.8)
  mid = mix(mid, [226, 156, 158], tw * 0.75)
  shadow = mix(shadow, [126, 92, 140], tw * 0.8)

  light = mix(light, [112, 116, 146], scene.thunder * 0.8)
  mid = mix(mid, [74, 78, 108], scene.thunder * 0.85)
  shadow = mix(shadow, [42, 44, 70], scene.thunder * 0.85)

  const n = scene.night * 0.94
  const storm = 1 - scene.thunder * 0.25
  return {
    light: mix(light, [112 * storm, 128 * storm, 172 * storm], n),
    mid: mix(mid, [66 * storm, 80 * storm, 120 * storm], n),
    shadow: mix(shadow, [34, 43, 74], n),
  }
}

function repaint(s: Shape, p: Palette, sky: RGB, force: boolean): boolean {
  const k = s.depth * 0.75
  const own: Palette = { light: mix(p.light, sky, k), mid: mix(p.mid, sky, k), shadow: mix(p.shadow, sky, k) }
  const key = [...own.light, ...own.mid, ...own.shadow].map((v) => Math.round(v) >> 2).join()
  if (!force && key === s.key) return false
  const ctx = s.canvas.getContext('2d')
  if (!ctx) return false
  s.key = key
  ctx.globalCompositeOperation = 'source-over'
  ctx.clearRect(0, 0, s.canvas.width, s.canvas.height)
  s.paint(ctx, own)
  return true
}

export function drawClouds(
  ctx: Ctx,
  w: number,
  h: number,
  set: Clouds,
  scene: WeatherScene,
  sky: { top: RGB; horizon: RGB },
  dt: number,
  wind: number,
  time: number,
): void {
  const p = palette(scene)
  const haze = mix(sky.top, sky.horizon, 0.45)
  let budget = dt > 0 ? REPAINTS_PER_FRAME : Infinity
  for (const s of set.shapes) {
    const first = s.key === ''
    if (!first && budget <= 0) continue
    if (repaint(s, p, haze, first)) budget--
  }
  // Köa om listan så att alla former får sin tur under långa övergångar
  if (budget <= 0) set.shapes.push(...set.shapes.splice(0, REPAINTS_PER_FRAME))

  const speedK = 1 + wind * 7

  // Molntäcket sänker sig när det blir mulet
  const cover = smooth(0.72, 1, scene.cloud)
  for (const d of set.decks) {
    d.x = (d.x + d.speed * speedK * dt) % 1
    if (cover <= 0.001) continue
    const dh = h * d.height
    const dw = Math.max(w * 0.8, dh * (DECK_W / DECK_H))
    const y = -dh * 1.1 * (1 - cover) - 6 + Math.sin(time * 0.35 + d.phase) * 5
    for (let x = (d.x - 1) * dw; x < w; x += dw) ctx.drawImage(d.shape.canvas, x, y, dw + 1, dh)
  }

  for (const c of set.clouds) {
    c.x += c.speed * speedK * dt
    if (c.x - c.size > 1) c.x = -c.size
    const a = smooth(c.threshold, c.threshold + 0.18, scene.cloud)
    if (a <= 0) continue
    const cw = Math.max(w * c.size, 150)
    const ch = cw * (CLOUD_H / CLOUD_W)
    // Guppar lite, sträcks ut en aning när det blåser
    const y = c.y * h + Math.sin(time * 0.5 + c.phase) * 6
    const squash = 1 + Math.sin(time * 0.7 + c.phase) * 0.015
    ctx.save()
    ctx.globalAlpha = a * 0.96
    ctx.translate(c.x * w, y)
    ctx.transform((c.flip ? -1 : 1) * squash * (1 + wind * 0.12), 0, -wind * 0.12, 1 / squash, 0, 0)
    ctx.drawImage(c.shape.canvas, -cw / 2, -ch / 2, cw, ch)
    ctx.restore()
  }
}
