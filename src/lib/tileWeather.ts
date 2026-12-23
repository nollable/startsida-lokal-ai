// Ritar vädret på EN ruta i knappstilen "Väderstyrd": snötäcke, regndroppar, dimma och solkant.
// Ingen React här. Komponenten TileWeather.tsx håller canvasen och kallar frame().

import { clamp01, css, mix, rand, type RGB } from './weatherArt/color'
import type { WeatherScene } from './weatherScene'

// Canvasen är större än rutan, så att snön kan ligga ovanpå och droppar falla under
export const TILE_PAD = { top: 34, side: 16, bottom: 30 }

export type TileWeatherRenderer = {
  resize(width: number, height: number, radius: number, dpr: number): void
  shake(fromX: number): void // snön rasar, med start vid musen
  // Ritar en bild. Returnerar true om något rör sig och mer behöver ritas
  frame(ctx: CanvasRenderingContext2D, scene: WeatherScene, dt: number, animate: boolean): boolean
}

type Flake = { x: number; y: number; r: number; vy: number; phase: number; star: boolean; lands: boolean }
type Clump = { x: number; y: number; vx: number; vy: number; r: number; life: number; powder: boolean }
type Bead = { x: number; y: number; r: number; speed: number; trail: number }
type Streak = { x: number; y: number; vy: number }
type Splash = { x: number; y: number; vx: number; vy: number; life: number }

const STEP = 3 // px mellan snötäckets mätpunkter
const REGROW_SECONDS = 22

const SNOW_DAY: RGB = [255, 255, 255]
const SNOW_NIGHT: RGB = [196, 212, 240]
const SHADE_DAY: RGB = [176, 203, 232]
const SHADE_NIGHT: RGB = [104, 130, 178]

// En droppe på glas: mörk upptill, ljus nertill, med en liten blänk.
// Ritas en gång och återanvänds som bild, det är mycket billigare än en ny gradient per droppe
let bead: HTMLCanvasElement | null = null
function beadSprite(): HTMLCanvasElement {
  if (bead) return bead
  bead = document.createElement('canvas')
  bead.width = bead.height = 24
  const c = bead.getContext('2d')
  if (!c) return bead
  const g = c.createLinearGradient(0, 0, 0, 24)
  g.addColorStop(0, 'rgba(10, 25, 50, 0.45)')
  g.addColorStop(0.55, 'rgba(150, 190, 230, 0.35)')
  g.addColorStop(1, 'rgba(235, 247, 255, 0.85)')
  c.fillStyle = g
  c.beginPath()
  c.ellipse(12, 12, 10.5, 12, 0, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = 'rgba(255, 255, 255, 0.9)'
  c.beginPath()
  c.arc(8.4, 7.8, 2.4, 0, Math.PI * 2)
  c.fill()
  return bead
}

export function createTileWeather(): TileWeatherRenderer {
  let w = 0
  let h = 0
  let radius = 20
  let started = false

  // Snötäcket: form och hur mycket som ligger kvar i varje mätpunkt
  const seed = [rand(0, 9), rand(0, 9), rand(0, 9), rand(0, 9)]
  let amount: number[] = []
  let release: number[] = [] // sekunder tills punkten rasar, -1 = ligger kvar
  const cap = document.createElement('canvas')
  let capKey = ''
  let capAge = 1
  let dpr = 1

  let flakes: Flake[] = []
  let clumps: Clump[] = []
  let beads: Bead[] = []
  let streaks: Streak[] = []
  let splashes: Splash[] = []
  let drips: Streak[] = []

  // Rutans överkant i höjdled, med rundade hörn
  function edgeY(x: number): number {
    const d = Math.min(x, w - x)
    if (d >= radius) return 0
    const k = radius - Math.max(0, d)
    return radius - Math.sqrt(Math.max(0, radius * radius - k * k))
  }

  // Drivans ojämna form, 0.55–1
  function drift(x: number): number {
    const n = Math.sin(x * 0.034 + seed[0]) * 0.55 + Math.sin(x * 0.079 + seed[1]) * 0.3 + Math.sin(x * 0.19 + seed[2]) * 0.15
    return 0.78 + n * 0.22
  }

  // Snökanten som hänger ner över framsidan, i ojämna flikar
  function lip(x: number): number {
    const a = Math.sin(x * 0.11 + seed[3]) * 0.5 + 0.5
    const b = Math.sin(x * 0.047 + seed[1] * 2) * 0.5 + 0.5
    return 0.25 + a * a * 0.45 + b * b * 0.5
  }

  const inset = (): number => radius * 0.22

  function pointX(i: number): number {
    return Math.min(w - inset(), inset() + i * STEP)
  }

  function depthAt(i: number, depth: number): number {
    const x = pointX(i)
    const side = Math.min(x, w - x) - inset()
    const dome = Math.sqrt(clamp01(side / 26))
    return depth * dome * drift(x) * amount[i]
  }

  function surfaceY(x: number, depth: number): number {
    const i = Math.max(0, Math.min(amount.length - 1, Math.round((x - inset()) / STEP)))
    return edgeY(x) - depthAt(i, depth)
  }

  // Mjuk kurva genom punkterna
  function curve(c: CanvasRenderingContext2D, pts: [number, number][]) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x, y] = pts[i]
      const [nx, ny] = pts[i + 1]
      c.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2)
    }
    const end = pts[pts.length - 1]
    c.lineTo(end[0], end[1])
  }

  // Snötäcket ritas till en egen canvas och ritas om bara när det ändrats
  function drawCap(depth: number, night: number) {
    const c = cap.getContext('2d')
    if (!c) return
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.clearRect(0, 0, cap.width, cap.height)
    c.translate(TILE_PAD.side, TILE_PAD.top)

    const top: [number, number][] = []
    const bottom: [number, number][] = []
    for (let i = 0; i < amount.length; i++) {
      const x = pointX(i)
      const e = edgeY(x)
      const side = Math.sqrt(clamp01((Math.min(x, w - x) - inset()) / 14))
      top.push([x, e - depthAt(i, depth)])
      bottom.push([x, e + lip(x) * depth * 0.75 * amount[i] * (0.35 + side * 0.65)])
    }
    const under = bottom.slice().reverse()

    const trace = (p: CanvasRenderingContext2D) => {
      p.beginPath()
      p.moveTo(top[0][0], top[0][1])
      curve(p, top)
      curve(p, under)
      p.closePath()
    }

    const white = css(mix(SNOW_DAY, SNOW_NIGHT, night * 0.55))
    const shade = css(mix(SHADE_DAY, SHADE_NIGHT, night * 0.6))

    // Skugga ner på rutan
    c.save()
    c.shadowColor = 'rgba(8, 20, 45, 0.5)'
    c.shadowBlur = 6 * dpr
    c.shadowOffsetY = 3 * dpr
    trace(c)
    c.fillStyle = white
    c.fill()
    c.restore()

    c.save()
    trace(c)
    c.clip()
    // Blå skugga längs underkanten ger tjocklek
    c.lineJoin = 'round'
    c.strokeStyle = shade
    for (const [width, alpha] of [[depth * 0.95, 0.22], [depth * 0.6, 0.3], [depth * 0.28, 0.5]]) {
      c.globalAlpha = alpha
      c.lineWidth = width
      c.beginPath()
      c.moveTo(under[0][0], under[0][1])
      curve(c, under)
      c.stroke()
    }
    // Korn i snön
    for (let i = 0; i < w * 0.7; i++) {
      const gx = (Math.sin(i * 12.9898 + seed[0]) * 43758.5453) % 1
      const gy = (Math.sin(i * 78.233 + seed[2]) * 24634.6345) % 1
      c.globalAlpha = 0.35
      c.fillStyle = i % 3 ? shade : '#fff'
      c.fillRect(Math.abs(gx) * w, -depth + Math.abs(gy) * depth * 2.1, 1.1, 1.1)
    }
    c.restore()
  }

  function drawFlake(ctx: CanvasRenderingContext2D, f: Flake, alpha: number) {
    ctx.globalAlpha = alpha
    if (!f.star) {
      ctx.beginPath()
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
      ctx.fill()
      return
    }
    // Sexuddig flinga
    const spin = f.phase * 0.4
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let i = 0; i < 6; i++) {
      const a = spin + (i * Math.PI) / 3
      const cx = Math.cos(a)
      const cy = Math.sin(a)
      ctx.moveTo(f.x, f.y)
      ctx.lineTo(f.x + cx * f.r, f.y + cy * f.r)
      for (const s of [-1, 1]) {
        const b = a + s * 0.9
        ctx.moveTo(f.x + cx * f.r * 0.55, f.y + cy * f.r * 0.55)
        ctx.lineTo(f.x + cx * f.r * 0.55 + Math.cos(b) * f.r * 0.38, f.y + cy * f.r * 0.55 + Math.sin(b) * f.r * 0.38)
      }
    }
    ctx.stroke()
  }

  function newFlake(anywhere: boolean): Flake {
    const star = Math.random() < 0.3
    return {
      x: rand(-8, w + 8),
      y: anywhere ? rand(-TILE_PAD.top, h) : -TILE_PAD.top,
      r: star ? rand(3, 4.4) : rand(0.9, 2),
      vy: star ? rand(14, 22) : rand(18, 34),
      phase: rand(0, 6),
      star,
      lands: Math.random() < 0.65,
    }
  }

  function snow(ctx: CanvasRenderingContext2D, scene: WeatherScene, dt: number, animate: boolean): boolean {
    const falling = scene.snow > 0.04
    const depth = 8 + 13 * scene.snow

    let changed = false
    for (let i = 0; i < amount.length; i++) {
      if (release[i] >= 0) {
        release[i] -= dt
        if (release[i] < 0) {
          const x = pointX(i)
          const d = depthAt(i, depth)
          if (d > 2) {
            clumps.push({ x, y: edgeY(x) - d / 2, vx: rand(-22, 22), vy: rand(-30, 15), r: rand(1.6, 2 + d * 0.22), life: 1, powder: false })
            for (let p = 0; p < 2; p++) {
              clumps.push({ x: x + rand(-3, 3), y: edgeY(x) - rand(0, d), vx: rand(-30, 30), vy: rand(-22, 14), r: rand(0.6, 1.4), life: 1, powder: true })
            }
          }
          amount[i] *= rand(0.12, 0.3)
          changed = true
        }
      } else {
        const goal = falling ? 1 : 0
        if (amount[i] !== goal) {
          const step = animate ? dt / REGROW_SECONDS : 1
          amount[i] = goal ? Math.min(1, amount[i] + step) : Math.max(0, amount[i] - step)
          changed = true
        }
      }
    }
    if (changed) {
      for (let i = 1; i < amount.length - 1; i++) amount[i] += ((amount[i - 1] + amount[i + 1]) / 2 - amount[i]) * 0.08
    }

    capAge += dt
    const lying = amount.some(a => a > 0.03)
    const key = `${depth.toFixed(1)} ${scene.night.toFixed(1)}`
    if (lying && ((changed && (capAge > 1 || clumps.length > 0)) || (key !== capKey && (capKey === '' || capAge > 0.25)) || !animate)) {
      drawCap(depth, scene.night)
      capKey = key
      capAge = 0
    }
    if (lying) ctx.drawImage(cap, -TILE_PAD.side, -TILE_PAD.top, cap.width / dpr, cap.height / dpr)

    if (animate) {
      const want = falling ? Math.round(5 + 11 * scene.snow) : 0
      if (flakes.length < want && Math.random() < dt * 8) flakes.push(newFlake(false))
      const drift = 6 + scene.wind * 70
      ctx.fillStyle = '#fff'
      ctx.strokeStyle = '#fff'
      flakes = flakes.filter(f => {
        f.phase += dt * 1.6
        f.y += f.vy * dt
        f.x += (Math.sin(f.phase) * 9 + drift) * dt
        if (f.x > w + 12) f.x = -12
        if (f.lands && f.x > inset() && f.x < w - inset() && f.y > surfaceY(f.x, depth)) return false
        if (f.y > h + TILE_PAD.bottom) return false
        const fadeIn = clamp01((f.y + TILE_PAD.top) / 14)
        const fadeOut = clamp01((h + TILE_PAD.bottom - f.y) / 40)
        const edge = clamp01((f.x + 14) / 8) * clamp01((w + 14 - f.x) / 8)
        drawFlake(ctx, f, Math.min(fadeIn, fadeOut, edge) * 0.95)
        return true
      })
      clumps = clumps.filter(c => {
        c.vy += (c.powder ? 60 : 330) * dt
        if (c.powder) c.vx *= 1 - 1.6 * dt
        c.x += c.vx * dt
        c.y += c.vy * dt
        c.life -= dt * (c.powder ? 0.9 : 0.8)
        const fade = clamp01((h + TILE_PAD.bottom - c.y) / 30)
        if (c.life <= 0 || fade <= 0) return false
        ctx.globalAlpha = Math.min(1, c.life * 2) * fade
        ctx.beginPath()
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2)
        ctx.fill()
        return true
      })
      ctx.globalAlpha = 1
    }
    return falling || changed || flakes.length > 0 || clumps.length > 0
  }

  const newBead = (r: number): Bead => ({ x: rand(5, w - 5), y: rand(6, h - 6), r, speed: 0, trail: 0 })

  // Hur många droppar som får plats, efter regn och rutans storlek
  function beadCount(rain: number): number {
    return rain > 0.04 ? Math.round((14 + 34 * rain) * ((w * h) / 22000)) : 0
  }

  function drawBead(ctx: CanvasRenderingContext2D, b: Bead) {
    const long = b.speed > 0 ? 1.25 : 1
    ctx.drawImage(beadSprite(), b.x - b.r, b.y - b.r * long, b.r * 2, b.r * 2 * long)
  }

  function rain(ctx: CanvasRenderingContext2D, scene: WeatherScene, dt: number, animate: boolean): boolean {
    const want = beadCount(scene.rain)
    if (!animate && beads.length < want) beads = Array.from({ length: want }, () => newBead(rand(1, 3)))
    if (beads.length < want && Math.random() < dt * 26) beads.push(newBead(rand(1, 2.4)))
    if (want === 0 && beads.length > 0 && Math.random() < dt * 8) beads.shift() // torkar upp

    ctx.save()
    ctx.beginPath()
    ctx.roundRect(1, 1, w - 2, h - 2, radius)
    ctx.clip()
    const eaten = new Set<Bead>()
    for (const b of beads) {
      if (animate) {
        if (b.speed === 0) {
          b.r += dt * rand(0, 0.24) * (0.3 + scene.rain)
          if (b.r > 3.7) b.speed = rand(28, 60)
        } else {
          // Rinner, ryckigt som på en ruta, och tar med sig dropparna den träffar
          const move = b.speed * dt * (0.35 + Math.abs(Math.sin(b.y * 0.09 + b.x)))
          b.y += move
          b.x += Math.sin(b.y * 0.13) * 7 * dt
          b.trail = Math.min(34, b.trail + move)
          for (const o of beads) {
            if (o !== b && o.speed === 0 && Math.abs(o.x - b.x) < b.r + o.r && Math.abs(o.y - b.y) < b.r + o.r) {
              eaten.add(o)
              b.r = Math.min(4.6, b.r + o.r * 0.12)
            }
          }
        }
      }
      if (b.trail > 2) {
        const g = ctx.createLinearGradient(0, b.y - b.trail, 0, b.y)
        g.addColorStop(0, 'rgba(220, 238, 255, 0)')
        g.addColorStop(1, 'rgba(220, 238, 255, 0.4)')
        ctx.strokeStyle = g
        ctx.lineWidth = b.r * 0.9
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(b.x, b.y - b.trail)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }
      drawBead(ctx, b)
      if (b.y > h + 4) {
        eaten.add(b)
        if (animate) drips.push({ x: b.x, y: h, vy: 10 })
      }
    }
    if (eaten.size) beads = beads.filter(b => !eaten.has(b))
    ctx.restore()

    if (animate) {
      if (Math.random() < dt * scene.rain * 13) streaks.push({ x: rand(6, w - 6), y: -TILE_PAD.top, vy: rand(330, 430) })
      ctx.lineCap = 'round'
      ctx.lineWidth = 1.3
      ctx.strokeStyle = 'rgba(214, 234, 255, 0.75)'
      streaks = streaks.filter(s => {
        s.y += s.vy * dt
        const floor = edgeY(s.x)
        if (s.y >= floor) {
          for (let i = 0; i < 4; i++) splashes.push({ x: s.x, y: floor, vx: rand(-42, 42), vy: rand(-75, -30), life: 1 })
          return false
        }
        ctx.beginPath()
        ctx.moveTo(s.x, Math.max(-TILE_PAD.top, s.y - 13))
        ctx.lineTo(s.x, s.y)
        ctx.stroke()
        return true
      })
      ctx.fillStyle = '#e4f2ff'
      splashes = splashes.filter(s => {
        s.vy += 330 * dt
        s.x += s.vx * dt
        s.y += s.vy * dt
        s.life -= dt * 2.6
        if (s.life <= 0) return false
        ctx.globalAlpha = s.life
        ctx.beginPath()
        ctx.arc(s.x, s.y, 1.1, 0, Math.PI * 2)
        ctx.fill()
        return true
      })
      drips = drips.filter(d => {
        d.vy += 420 * dt
        d.y += d.vy * dt
        const left = clamp01((h + TILE_PAD.bottom - d.y) / 16)
        if (left <= 0) return false
        ctx.globalAlpha = left
        ctx.beginPath()
        ctx.ellipse(d.x, d.y, 1.6, 2.6, 0, 0, Math.PI * 2)
        ctx.fill()
        return true
      })
      ctx.globalAlpha = 1
    }
    return want > 0 || beads.length + streaks.length + splashes.length + drips.length > 0
  }

  // Imma som ligger tätast nertill
  function fog(ctx: CanvasRenderingContext2D, scene: WeatherScene) {
    if (scene.fog < 0.02) return
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, `rgba(226, 234, 242, ${0.12 * scene.fog})`)
    g.addColorStop(1, `rgba(226, 234, 242, ${0.62 * scene.fog})`)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.roundRect(0, 0, w, h, radius)
    ctx.fill()
  }

  // Ljus kant från solens håll (vänster på morgonen, höger på kvällen). Månljus på natten
  function sunEdge(ctx: CanvasRenderingContext2D, scene: WeatherScene) {
    const clear = clamp01(1 - scene.cloud * 1.25) * (1 - scene.fog)
    if (clear < 0.03) return
    const day = scene.night < 0.6
    const side = day ? clamp01((scene.dayTime - 1) / 4) : 0.75
    const low = day ? clamp01(Math.abs(scene.dayTime - 3) / 2) : 0
    const [r, g, b] = day ? [255, 246 - 60 * low, 214 - 110 * low] : [190, 212, 255]
    const color = (a: number): string => `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${a * clear * (day ? 1 : 0.6)})`

    const x = side * w
    const glow = ctx.createRadialGradient(x, 0, 0, x, 0, w * 0.85)
    glow.addColorStop(0, color(0.34))
    glow.addColorStop(1, color(0))
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.roundRect(0, 0, w, h, radius)
    ctx.fill()
    const rim = ctx.createRadialGradient(x, 0, 0, x, 0, w * 0.75)
    rim.addColorStop(0, color(0.95))
    rim.addColorStop(1, color(0))
    ctx.strokeStyle = rim
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.roundRect(0.5, 0.5, w - 1, h - 1, radius)
    ctx.stroke()
  }

  return {
    resize(width, height, r, ratio) {
      w = width
      h = height
      radius = Math.min(r, width / 2, height / 2)
      dpr = ratio
      cap.width = Math.round((w + TILE_PAD.side * 2) * dpr)
      cap.height = Math.round((h + TILE_PAD.top + TILE_PAD.bottom) * dpr)
      capKey = ''
      const n = Math.max(2, Math.ceil((w - inset() * 2) / STEP) + 1)
      if (amount.length !== n) {
        // Ny storlek: behåll lika mycket snö som innan
        const kept = amount.length ? amount.reduce((a, b) => a + b, 0) / amount.length : 0
        amount = Array.from({ length: n }, () => kept)
        release = Array.from({ length: n }, () => -1)
      }
      beads = beads.filter(b => b.x < w && b.y < h)
    },
    shake(fromX) {
      for (let i = 0; i < amount.length; i++) {
        if (release[i] < 0 && amount[i] > 0.3) release[i] = Math.abs(pointX(i) - fromX) * 0.0022 + rand(0, 0.05)
      }
    },
    frame(ctx, scene, dt, animate) {
      if (w === 0) return false // storleken är inte mätt än
      if (!started) {
        started = true
        // Första bilden: snön ligger redan på rutorna och regnet har redan blött ner dem
        amount.fill(scene.snow > 0.04 ? 1 : 0)
        if (animate && scene.snow > 0.04) flakes = Array.from({ length: Math.round(4 + 8 * scene.snow) }, () => newFlake(true))
        beads = Array.from({ length: beadCount(scene.rain) }, () => newBead(rand(1, 3.2)))
      }
      ctx.clearRect(0, 0, w + TILE_PAD.side * 2, h + TILE_PAD.top + TILE_PAD.bottom)
      ctx.save()
      ctx.translate(TILE_PAD.side, TILE_PAD.top)
      sunEdge(ctx, scene)
      fog(ctx, scene)
      const wet = rain(ctx, scene, dt, animate)
      const white = snow(ctx, scene, dt, animate)
      ctx.restore()
      return animate && (wet || white)
    },
  }
}
