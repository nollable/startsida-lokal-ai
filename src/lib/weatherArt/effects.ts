// Åska och vind: grenade blixtar, vindslingor med krull och löv som virvlar förbi.

import { clamp01, css, rand, type RGB } from './color'

type Ctx = CanvasRenderingContext2D
type Point = { x: number; y: number } // andel av bredden respektive höjden

export type Flash = { t: number; x: number; branches: { points: Point[]; width: number }[] }

const TAU = Math.PI * 2
const FLASH_SECONDS = 0.75

// ---------- Åska ----------

function zigzag(from: Point, to: Point, wobble: number): Point[] {
  let points = [from, to]
  for (let round = 0; round < 5; round++) {
    const next: Point[] = [points[0]]
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]
      const b = points[i]
      next.push({ x: (a.x + b.x) / 2 + rand(-wobble, wobble), y: (a.y + b.y) / 2 + rand(-wobble, wobble) * 0.5 }, b)
    }
    points = next
    wobble /= 2
  }
  return points
}

// Slår oftast ned vid sidorna, så att den inte hamnar bakom rutorna
export function makeFlash(): Flash {
  const x = Math.random() < 0.5 ? rand(0.06, 0.24) : rand(0.76, 0.94)
  const branches: Flash['branches'] = []
  if (Math.random() < 0.75) {
    const main = zigzag({ x, y: 0.16 }, { x: x + rand(-0.05, 0.05), y: 0.9 }, 0.035)
    branches.push({ points: main, width: 3.5 })
    for (let i = 0; i < 3; i++) {
      const p = main[Math.floor(rand(0.2, 0.7) * main.length)]
      const side = Math.random() < 0.5 ? -1 : 1
      branches.push({
        points: zigzag(p, { x: p.x + side * rand(0.03, 0.08), y: p.y + rand(0.1, 0.22) }, 0.016),
        width: 1.6,
      })
    }
  }
  return { t: 0, x, branches }
}

// Ritar blixten och flyttar fram den. Returnerar false när den är klar.
// Ljuset slår till en gång och klingar av mjukt, utan snabbt flimmer
export function drawFlash(ctx: Ctx, w: number, h: number, f: Flash, dt: number): boolean {
  f.t += dt / FLASH_SECONDS
  if (f.t >= 1) return false
  const i = Math.min(1, f.t / 0.06) * (1 - f.t) ** 1.8

  // Molnen lyser upp inifrån runt nedslaget
  const r = Math.max(w * 0.34, h * 0.5)
  const g = ctx.createRadialGradient(f.x * w, h * 0.12, 0, f.x * w, h * 0.12, r)
  g.addColorStop(0, `rgba(214, 208, 255, ${0.75 * i})`)
  g.addColorStop(0.4, `rgba(170, 176, 255, ${0.3 * i})`)
  g.addColorStop(1, 'rgba(150, 160, 255, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = `rgba(200, 210, 255, ${0.13 * i})`
  ctx.fillRect(0, 0, w, h)

  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  for (const b of f.branches) {
    const path = new Path2D()
    b.points.forEach((p, n) => (n ? path.lineTo(p.x * w, p.y * h) : path.moveTo(p.x * w, p.y * h)))
    ctx.strokeStyle = `rgba(160, 170, 255, ${0.35 * i})`
    ctx.lineWidth = b.width * 4
    ctx.stroke(path)
    ctx.strokeStyle = `rgba(255, 252, 226, ${Math.min(1, i * 1.3)})`
    ctx.lineWidth = b.width
    ctx.stroke(path)
  }
  return true
}

// ---------- Vind ----------

type Swirl = { x: number; y: number; t: number; len: number; curl: number; seconds: number }
type Leaf = { x: number; y: number; phase: number; size: number; color: RGB; speed: number; a: number }

export type WindArt = { swirls: Swirl[]; swirlIn: number; leaves: Leaf[] }

const LEAF_COLORS: RGB[] = [
  [226, 142, 58],
  [204, 92, 52],
  [232, 186, 82],
  [150, 160, 74],
]

export function makeWind(): WindArt {
  return { swirls: [], swirlIn: 0, leaves: [] }
}

// Punkt på slingan: en lätt våg som avslutas med en krull
function swirlPoint(s: Swirl, k: number): Point {
  if (k < 0.68) {
    const u = k / 0.68
    return { x: s.x + u * s.len, y: s.y + Math.sin(u * TAU) * 9 * (1 - u) }
  }
  const angle = ((k - 0.68) / 0.32) * Math.PI * 1.8
  const r = s.curl * (1 - (angle / TAU) * 0.45)
  return { x: s.x + s.len + r * Math.sin(angle), y: s.y - s.curl + r * Math.cos(angle) }
}

export function drawWind(
  ctx: Ctx,
  w: number,
  h: number,
  art: WindArt,
  wind: number,
  snow: number,
  night: number,
  dt: number,
  time: number,
): void {
  // Slingor från ungefär 4 m/s, tätare ju mer det blåser
  art.swirlIn -= dt * clamp01((wind - 0.24) * 2)
  if (art.swirlIn <= 0) {
    art.swirlIn = rand(0.25, 0.8)
    art.swirls.push({
      x: rand(-0.1, 0.85) * w,
      y: rand(0.12, 0.88) * h,
      t: 0,
      len: rand(150, 330),
      curl: rand(12, 26),
      seconds: rand(1.3, 2) - Math.min(0.6, wind * 0.5),
    })
  }
  art.swirls = art.swirls.filter((s) => s.t < 1)
  ctx.lineCap = 'round'
  for (const s of art.swirls) {
    s.t += dt / s.seconds
    s.x += wind * 120 * dt
    const head = Math.min(1, s.t * 1.7)
    const tail = Math.max(0, (s.t - 0.4) / 0.6)
    if (tail >= head) continue
    ctx.strokeStyle = css([232, 242, 255], (0.5 - night * 0.15) * Math.sin(Math.PI * Math.min(1, s.t)))
    ctx.lineWidth = 2.2
    ctx.beginPath()
    for (let i = 0; i <= 36; i++) {
      const p = swirlPoint(s, tail + (head - tail) * (i / 36))
      if (i) ctx.lineTo(p.x, p.y)
      else ctx.moveTo(p.x, p.y)
    }
    ctx.stroke()
  }

  // Löv från ungefär 5 m/s, inte när det snöar
  const target = Math.round(clamp01((wind - 0.3) * 1.5) * 26 * (1 - clamp01(snow * 3)))
  if (art.leaves.length < target && Math.random() < dt * 6) {
    art.leaves.push({
      x: -30,
      y: rand(0.25, 0.95) * h,
      phase: rand(0, TAU),
      size: rand(6, 11),
      color: LEAF_COLORS[Math.floor(Math.random() * LEAF_COLORS.length)],
      speed: rand(0.8, 1.25),
      a: 1,
    })
  }
  art.leaves = art.leaves.filter((l) => l.x < w + 40 && l.a > 0)
  for (const l of art.leaves) {
    if (art.leaves.length > target + 3) l.a -= dt * 0.3
    l.phase += dt * (2 + wind * 3) * l.speed
    l.x += (70 + wind * 420) * l.speed * dt * (1 + 0.35 * Math.sin(l.phase))
    l.y += (Math.cos(l.phase) * 70 + 8) * dt
    ctx.save()
    ctx.globalAlpha = Math.max(0, l.a) * 0.95
    ctx.translate(l.x, l.y)
    ctx.rotate(l.phase * 1.4)
    ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(l.phase * 1.7 + time * 0.2))) // tumlar runt
    ctx.fillStyle = css([l.color[0] * (1 - night * 0.45), l.color[1] * (1 - night * 0.45), l.color[2] * (1 - night * 0.3)])
    ctx.beginPath()
    ctx.moveTo(-l.size, 0)
    ctx.quadraticCurveTo(0, -l.size * 0.9, l.size, 0)
    ctx.quadraticCurveTo(0, l.size * 0.9, -l.size, 0)
    ctx.fill()
    ctx.strokeStyle = 'rgba(60, 30, 20, 0.45)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(-l.size * 1.4, 0)
    ctx.lineTo(l.size * 0.6, 0)
    ctx.stroke()
    ctx.restore()
  }
}
