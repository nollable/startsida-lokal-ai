// Regn i tre djup med plask mot marken, och snö med små flingor och stora snurrande kristaller.

import { css, rand, type RGB } from './color'
import { groundAt } from './land'

type Ctx = CanvasRenderingContext2D

type Particle = {
  x: number
  y: number
  depth: number // 0 långt bort … 1 nära
  phase: number
  spin: number
  a: number // tonas in och ut när antalet ändras
  dying: boolean
}

type Splash = { x: number; y: number; t: number; size: number }

export type Precipitation = { rain: Particle[]; snow: Particle[]; splashes: Splash[]; flake: HTMLCanvasElement; primed: boolean }

// Var marken ligger, som andel av höjden, för ett x mellan 0 och 1.
// Utan egen mark används kullarna i vädertemat
export type Ground = { rain: (x: number) => number; snow: (x: number) => number }

const TAU = Math.PI * 2
const MAX_RAIN = 420
const MAX_SNOW = 260
const PER_FRAME = 6 // läggs till och tas bort gradvis
const FADE = 1.2
const MARGIN = 80
const SPLASH_SECONDS = 0.4
const BIG_FLAKE = 0.93 // närmare än så blir en kristall

// Sexuddig snökristall
function flakeSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = c.height = 96
  const ctx = c.getContext('2d')
  if (!ctx) return c
  ctx.translate(48, 48)
  ctx.strokeStyle = 'rgb(240, 247, 255)'
  ctx.lineWidth = 4.5
  ctx.lineCap = 'round'
  for (let i = 0; i < 6; i++) {
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, -42)
    for (const [y, len] of [[-18, 9], [-29, 12]]) {
      ctx.moveTo(-len, y - len * 0.8)
      ctx.lineTo(0, y)
      ctx.lineTo(len, y - len * 0.8)
    }
    ctx.stroke()
    ctx.rotate(TAU / 6)
  }
  return c
}

export function makePrecipitation(): Precipitation {
  return { rain: [], snow: [], splashes: [], flake: flakeSprite(), primed: false }
}

function balance(list: Particle[], target: number, w: number, h: number, prefill: boolean, dt: number): void {
  let alive = 0
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i]
    p.a = p.dying ? p.a - dt / FADE : Math.min(1, p.a + dt / FADE)
    if (p.a <= 0) {
      list[i] = list[list.length - 1]
      list.pop()
    } else if (!p.dying) alive++
  }
  const add = prefill ? target - alive : Math.min(target - alive, PER_FRAME)
  for (let i = 0; i < add; i++) {
    list.push({
      x: rand(-MARGIN, w + MARGIN),
      y: rand(0, h),
      depth: Math.random(),
      phase: rand(0, TAU),
      spin: rand(-0.8, 0.8),
      a: prefill ? 1 : 0.01,
      dying: false,
    })
  }
  let excess = Math.min(alive - target, PER_FRAME)
  for (const p of list) {
    if (excess <= 0) break
    if (!p.dying) {
      p.dying = true
      excess--
    }
  }
}

function wrapX(x: number, w: number): number {
  if (x > w + MARGIN) return x - w - MARGIN * 2
  return x < -MARGIN ? x + w + MARGIN * 2 : x
}

export function drawPrecipitation(
  ctx: Ctx,
  w: number,
  h: number,
  set: Precipitation,
  rain: number,
  snow: number,
  cover: number,
  night: number,
  dt: number,
  wind: number,
  ground: Ground = { rain: (x) => groundAt(x, cover), snow: (x) => groundAt(x, cover) },
): void {
  const area = Math.max(0.4, Math.min(1, (w * h) / 2_000_000))
  const prefill = !set.primed
  set.primed = true
  balance(set.rain, Math.round(rain * MAX_RAIN * area), w, h, prefill, dt)
  balance(set.snow, Math.round(snow * MAX_SNOW * area), w, h, prefill, dt)

  // ---------- Regn ----------
  const slant = 0.06 + wind * 0.75
  const water: RGB = [200 - night * 40, 222 - night * 30, 248]
  const paths = [new Path2D(), new Path2D(), new Path2D()]
  for (const p of set.rain) {
    const vy = (620 + p.depth * 820) * (1 + wind * 0.3)
    p.y += vy * dt
    p.x = wrapX(p.x + vy * slant * dt, w)
    // Droppen slår i marken en bit ner på kullen, olika långt beroende på djup
    const floor = Math.min(h, ground.rain(p.x / w) * h + p.depth * h * 0.06)
    if (p.y > floor) {
      if (Math.random() < 0.55) set.splashes.push({ x: p.x, y: floor, t: 0, size: 3 + p.depth * 5 })
      p.y = -rand(0, h * 0.2)
      p.x = rand(-MARGIN - slant * h * 0.5, w + MARGIN)
    }
    const len = (9 + p.depth * 20) * p.a
    const path = paths[Math.min(2, Math.floor(p.depth * 3))]
    path.moveTo(p.x, p.y)
    path.lineTo(p.x - len * slant, p.y - len)
  }
  ctx.lineCap = 'round'
  if (set.rain.length > 0) {
    paths.forEach((path, i) => {
      ctx.lineWidth = [1, 1.6, 2.4][i]
      ctx.strokeStyle = css(water, [0.28, 0.42, 0.55][i])
      ctx.stroke(path)
    })
  }

  // Plask: en ring som växer och två små droppar som hoppar
  set.splashes = set.splashes.filter((s) => s.t < 1)
  ctx.lineWidth = 1.3
  for (const s of set.splashes) {
    s.t += dt / SPLASH_SECONDS
    const fade = 1 - s.t
    if (fade <= 0) continue
    ctx.strokeStyle = css(water, 0.65 * fade)
    ctx.beginPath()
    ctx.ellipse(s.x, s.y, s.size * (0.4 + s.t * 1.2), s.size * 0.35 * (0.4 + s.t), 0, 0, TAU)
    ctx.stroke()
    ctx.fillStyle = css(water, 0.8 * fade)
    const jump = Math.sin(Math.PI * s.t) * s.size * 1.8
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.arc(s.x + side * s.size * s.t * 1.3 + wind * 10 * s.t, s.y - jump, 1.2, 0, TAU)
      ctx.fill()
    }
  }

  // ---------- Snö ----------
  ctx.fillStyle = 'rgb(255, 255, 255)'
  for (const p of set.snow) {
    const big = p.depth > BIG_FLAKE
    p.phase += dt * (0.7 + p.depth * 0.8)
    p.y += (26 + p.depth * 62) * (1 + wind * 0.4) * dt
    p.x = wrapX(p.x + wind * (90 + p.depth * 260) * dt, w)
    if (p.y > (ground.snow(p.x / w) + p.depth * 0.06) * h) {
      p.y = -rand(10, 60)
      p.x = rand(-MARGIN, w + MARGIN)
    }
    const x = p.x + Math.sin(p.phase) * (6 + p.depth * 22)
    if (big) {
      const s = 15 + ((p.depth - BIG_FLAKE) / (1 - BIG_FLAKE)) * 15
      ctx.save()
      ctx.globalAlpha = p.a * 0.85
      ctx.translate(x, p.y)
      ctx.rotate(p.phase * p.spin)
      ctx.drawImage(set.flake, -s / 2, -s / 2, s, s)
      ctx.restore()
    } else {
      ctx.globalAlpha = p.a * (0.45 + p.depth * 0.5)
      ctx.beginPath()
      ctx.arc(x, p.y, 1 + p.depth * 2.6, 0, TAU)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
}
