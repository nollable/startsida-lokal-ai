// Himlen: gradient, stjärnor, stjärnfall, måne, sol, regnbåge och fåglar.

import type { WeatherScene } from '../weatherScene'
import { clamp01, css, rand, smooth, wrapDay, type RGB } from './color'

type Ctx = CanvasRenderingContext2D
const TAU = Math.PI * 2

export function drawSky(ctx: Ctx, w: number, h: number, top: RGB, horizon: RGB): void {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, css(top))
  g.addColorStop(0.92, css(horizon))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

function glow(ctx: Ctx, x: number, y: number, r: number, color: RGB, alpha: number): void {
  if (alpha <= 0.01) return
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, css(color, Math.min(alpha, 0.99)))
  g.addColorStop(0.35, css(color, alpha * 0.4))
  g.addColorStop(1, css(color, 0))
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}

// Bana över himlen. u går från -1 (upp) till 1 (ned). Passerar mitten snabbt och högt,
// så att solen och månen inte blir stående bakom klockan
function arc(u: number, reach: number, high: number, low: number): { x: number; y: number } {
  const x = 0.5 + reach * Math.sign(u) * Math.abs(u) ** 0.35
  const y = low + (high - low) * (1 - u * u) - 0.35 * Math.exp(-((u / 0.05) ** 2))
  return { x, y }
}

// ---------- Stjärnor ----------

export type Stars = { x: number; y: number; r: number; phase: number; rate: number; a: number }[]

export function makeStars(): Stars {
  return Array.from({ length: 170 }, () => ({
    x: Math.random(),
    y: Math.random() ** 1.3 * 0.8,
    r: rand(0.5, 1.6),
    phase: rand(0, TAU),
    rate: rand(0.6, 2.4),
    a: rand(0.4, 1),
  }))
}

export function starVisibility(scene: WeatherScene): number {
  return clamp01(scene.night * 1.2 - 0.2) * (1 - clamp01(scene.cloud / 0.85)) * (1 - scene.fog * 0.8)
}

export function drawStars(ctx: Ctx, w: number, h: number, stars: Stars, vis: number, time: number): void {
  ctx.fillStyle = 'rgb(236, 241, 255)'
  ctx.strokeStyle = 'rgb(236, 241, 255)'
  ctx.lineWidth = 0.8
  for (const s of stars) {
    const twinkle = 0.65 + 0.35 * Math.sin(time * s.rate + s.phase)
    ctx.globalAlpha = vis * s.a * twinkle
    const x = s.x * w
    const y = s.y * h
    ctx.beginPath()
    ctx.arc(x, y, s.r, 0, TAU)
    ctx.fill()
    if (s.r > 1.35) {
      // De största får ett litet stjärnkors
      const k = s.r * 4 * twinkle
      ctx.beginPath()
      ctx.moveTo(x - k, y)
      ctx.lineTo(x + k, y)
      ctx.moveTo(x, y - k)
      ctx.lineTo(x, y + k)
      ctx.stroke()
    }
  }
  ctx.globalAlpha = 1
}

export type Meteor = { x: number; y: number; t: number }

export function makeMeteor(): Meteor {
  return { x: rand(0.1, 0.9), y: rand(0.04, 0.3), t: 0 }
}

// t går 0–1 under stjärnfallet
export function drawMeteor(ctx: Ctx, w: number, h: number, m: Meteor, vis: number): void {
  const x = m.x * w + m.t * 420
  const y = m.y * h + m.t * 170
  const len = 130 * Math.sin(Math.PI * m.t)
  const g = ctx.createLinearGradient(x, y, x - len, y - len * 0.4)
  g.addColorStop(0, `rgba(255, 255, 255, ${vis * Math.sin(Math.PI * m.t)})`)
  g.addColorStop(1, 'rgba(255, 255, 255, 0)')
  ctx.strokeStyle = g
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x - len, y - len * 0.4)
  ctx.stroke()
}

// ---------- Måne ----------

const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14)
const MONTH_MS = 29.530588853 * 86_400_000

// Verklig månfas: 0 nymåne, 0.5 fullmåne
function moonPhase(ms: number): number {
  return (((ms - NEW_MOON) / MONTH_MS) % 1 + 1) % 1
}

const CRATERS = [
  [-0.35, -0.25, 0.2],
  [0.25, 0.1, 0.26],
  [-0.15, 0.45, 0.15],
  [0.38, -0.42, 0.12],
  [-0.55, 0.2, 0.1],
]

// Månljuset som silar genom molntäcket när det är mulet
export function drawMoonThroughClouds(ctx: Ctx, w: number, h: number, scene: WeatherScene): void {
  const a = smooth(0.7, 1, scene.cloud) * smooth(0.25, 0.8, scene.night) * (1 - scene.thunder)
  if (a <= 0.01) return
  const p = moonAt(scene)
  const r = Math.min(w, h)
  glow(ctx, p.x * w, p.y * h, r * 0.4, [186, 204, 255], 0.3 * a)
  glow(ctx, p.x * w, p.y * h, r * 0.075, [236, 238, 240], 0.7 * a)
}

function moonAt(scene: WeatherScene): { x: number; y: number } {
  const d = wrapDay(scene.dayTime)
  return arc(d > 3 ? d - 6 : d, 0.36, 0.17, 0.5)
}

export function drawMoon(ctx: Ctx, w: number, h: number, scene: WeatherScene): void {
  const vis = smooth(0.25, 0.8, scene.night) * (1 - scene.fog * 0.6)
  if (vis <= 0.01) return
  const p = moonAt(scene)
  const x = p.x * w
  const y = p.y * h
  const r = Math.min(w, h) * 0.048

  glow(ctx, x, y, r * 7, [190, 208, 255], 0.34 * vis)

  ctx.save()
  ctx.globalAlpha = vis
  ctx.translate(x, y)
  ctx.rotate(-0.35)
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, TAU)
  ctx.clip()
  // Den mörka delen anas svagt, den belysta ritas som halvcirkel + ellips
  ctx.fillStyle = 'rgb(48, 58, 92)'
  ctx.fillRect(-r, -r, r * 2, r * 2)
  const phase = moonPhase(Date.now())
  const side = phase < 0.5 ? 1 : -1 // växande måne lyser från höger
  const k = Math.cos(phase * TAU) // 1 ny, -1 full
  ctx.beginPath()
  ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, side < 0)
  ctx.ellipse(0, 0, r * Math.abs(k), r, 0, Math.PI / 2, -Math.PI / 2, k * side > 0)
  ctx.clip()
  ctx.fillStyle = 'rgb(240, 238, 222)'
  ctx.fillRect(-r, -r, r * 2, r * 2)
  for (const [cx, cy, cr] of CRATERS) {
    ctx.fillStyle = 'rgb(208, 208, 200)'
    ctx.beginPath()
    ctx.arc(cx * r, cy * r, cr * r, 0, TAU)
    ctx.fill()
    ctx.fillStyle = 'rgb(222, 221, 210)'
    ctx.beginPath()
    ctx.arc((cx + 0.03) * r, (cy + 0.04) * r, cr * r * 0.8, 0, TAU)
    ctx.fill()
  }
  ctx.restore()
}

// ---------- Sol ----------

export function drawSun(ctx: Ctx, w: number, h: number, scene: WeatherScene, time: number): void {
  const u = (wrapDay(scene.dayTime) - 3) / 2
  if (Math.abs(u) > 1.25) return
  const low = smooth(0.45, 1, Math.abs(u)) // 1 vid horisonten
  const p = arc(u, 0.37, 0.15, 0.86)
  const x = p.x * w
  const y = p.y * h
  const r = Math.min(w, h) * (0.055 + low * 0.02)
  const clear = 1 - smooth(0.45, 1, scene.cloud)
  const vis = (0.12 + 0.88 * clear) * (1 - scene.fog * 0.5) * (1 - scene.thunder)
  const warm: RGB = [255, 214 - low * 60, 120 - low * 40]

  glow(ctx, x, y, r * (7 + low * 5), warm, 0.5 * vis)

  ctx.save()
  ctx.translate(x, y)

  // Strålar: varannan lång och kort, snurrar sakta och andas
  ctx.rotate(time * 0.08)
  ctx.fillStyle = css(warm, 0.75)
  ctx.globalAlpha = vis * clear
  for (let i = 0; i < 16; i++) {
    const pulse = 1 + 0.12 * Math.sin(time * 1.6 + i * 1.3)
    const tip = r * (i % 2 ? 1.65 : 2.05) * pulse
    ctx.rotate(TAU / 16)
    ctx.beginPath()
    ctx.moveTo(-r * 0.12, -r * 1.2)
    ctx.quadraticCurveTo(0, -tip * 1.04, r * 0.12, -r * 1.2)
    ctx.closePath()
    ctx.fill()
  }
  ctx.rotate(-time * 0.08)

  ctx.globalAlpha = vis
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r)
  g.addColorStop(0, css([255, 246 - low * 20, 200 - low * 40]))
  g.addColorStop(1, css([255, 200 - low * 70, 84 - low * 10]))
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, TAU)
  ctx.fill()
  ctx.restore()
}

// ---------- Regnbåge ----------

const BOW: RGB[] = [
  [240, 100, 100],
  [246, 168, 92],
  [248, 226, 120],
  [120, 208, 140],
  [104, 172, 240],
  [168, 128, 226],
]

// Vid regnskurar på dagen, när molnen inte täcker hela himlen
export function drawRainbow(ctx: Ctx, w: number, h: number, scene: WeatherScene): void {
  const a = clamp01(scene.rain * 3) * smooth(0.92, 0.65, scene.cloud) * smooth(0.3, 0, scene.night) * (1 - scene.snow)
  if (a <= 0.01) return
  const band = h * 0.014
  ctx.lineWidth = band + 1
  BOW.forEach((c, i) => {
    ctx.strokeStyle = css(c, 0.32 * a)
    ctx.beginPath()
    ctx.arc(w * 0.5, h * 1.12, Math.min(w * 0.42, h * 0.95) - i * band, Math.PI, TAU)
    ctx.stroke()
  })
}

// ---------- Fåglar ----------

export type Flock = { x: number; y: number; speed: number; birds: { dx: number; dy: number; phase: number }[] }

export function makeFlock(): Flock {
  return {
    x: -0.08,
    y: rand(0.1, 0.3),
    speed: rand(0.025, 0.04),
    birds: Array.from({ length: Math.round(rand(3, 6)) }, (_, i) => ({
      dx: -i * 24 - rand(0, 10),
      dy: (i % 2 ? 1 : -1) * i * 8 + rand(-4, 4),
      phase: rand(0, TAU),
    })),
  }
}

export function drawFlock(ctx: Ctx, w: number, h: number, f: Flock, alpha: number, time: number): void {
  ctx.strokeStyle = `rgba(36, 48, 72, ${0.75 * alpha})`
  ctx.lineWidth = 2
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (const b of f.birds) {
    const x = f.x * w + b.dx
    const y = f.y * h + b.dy + Math.sin(time * 1.2 + b.phase) * 4
    const flap = Math.sin(time * 9 + b.phase) * 5
    ctx.moveTo(x - 9, y - flap)
    ctx.quadraticCurveTo(x - 4, y - 4, x, y)
    ctx.quadraticCurveTo(x + 4, y - 4, x + 9, y - flap)
  }
  ctx.stroke()
}
