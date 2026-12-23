// Högtidspynt kring stugan och på ängen. Allt härleds ur time, så här finns inget eget tillstånd.

import type { Calendar } from '../season'
import { css, mix, type RGB } from './color'

type Ctx = CanvasRenderingContext2D

export type Stage = {
  w: number
  h: number
  ground: (x: number) => number // markens y i pixlar vid x (andel av bredden)
  cx: number // stugans läge
  cy: number
  cs: number // stugans storlek
  cover: number
  wind: number
  time: number
  tone: (c: RGB) => RGB
}

const TAU = Math.PI * 2

export function circle(ctx: Ctx, x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fill()
}

export function glow(ctx: Ctx, x: number, y: number, r: number, color: RGB, alpha: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, css(color, alpha))
  g.addColorStop(1, css(color, 0))
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}

export function poly(ctx: Ctx, color: string, points: [number, number][]): void {
  ctx.fillStyle = color
  ctx.beginPath()
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.fill()
}

export function flame(ctx: Ctx, x: number, y: number, s: number, time: number, seed: number): void {
  const f = 1 + 0.18 * Math.sin(time * 9 + seed * 3) * Math.sin(time * 5.3 + seed)
  glow(ctx, x, y - s, s * 4, [255, 190, 90], 0.35)
  ctx.fillStyle = 'rgb(255, 206, 90)'
  ctx.beginPath()
  ctx.moveTo(x, y - s * 2.2 * f)
  ctx.quadraticCurveTo(x + s * 0.9, y - s * 0.6, x, y)
  ctx.quadraticCurveTo(x - s * 0.9, y - s * 0.6, x, y - s * 2.2 * f)
  ctx.fill()
}

// Julgran med ljusslinga och stjärna i fönstret
function christmas(ctx: Ctx, st: Stage): void {
  const { cx, cy, cs, time, tone } = st
  const x = cx - cs * 1.75
  const y = cy + cs * 0.1
  const s = cs * 1.9
  for (const [from, to, half] of [[0.08, 0.55, 0.34], [0.32, 0.8, 0.26], [0.56, 1, 0.18]]) {
    poly(ctx, css(tone([36, 92, 60])), [[x, y - to * s], [x + half * s, y - from * s], [x - half * s, y - from * s]])
  }
  const colors: RGB[] = [[255, 92, 80], [255, 214, 90], [110, 190, 255], [130, 230, 130]]
  for (let i = 0; i < 16; i++) {
    const k = 0.12 + (i / 16) * 0.76
    const lx = x + Math.sin(i * 2.4) * (1 - k) * s * 0.28
    const color = colors[i % 4]
    const on = 0.7 + 0.3 * Math.sin(time * 2 + i * 1.7)
    glow(ctx, lx, y - k * s, cs * 0.18, color, 0.55 * on)
    circle(ctx, lx, y - k * s, cs * 0.045, css(color))
  }
  circle(ctx, x, y - s, cs * 0.09, 'rgb(255, 226, 120)')
  glow(ctx, x, y - s, cs * 0.5, [255, 220, 120], 0.6)

  // Adventsstjärna i vänstra fönstret
  const sx = cx - cs * 0.32
  const sy = cy - cs * 0.31
  glow(ctx, sx, sy, cs * 0.55, [255, 190, 80], 0.6)
  poly(
    ctx,
    'rgb(255, 210, 100)',
    Array.from({ length: 14 }, (_, i): [number, number] => {
      const r = cs * (i % 2 ? 0.045 : 0.12)
      const a = (i / 14) * TAU - Math.PI / 2
      return [sx + Math.cos(a) * r, sy + Math.sin(a) * r]
    }),
  )
}

// Adventsljusstake i högra fönstret, ett ljus per söndag
function advent(ctx: Ctx, st: Stage, lit: number): void {
  const { cx, cy, cs, time } = st
  const y = cy - cs * 0.2
  ctx.fillStyle = 'rgb(120, 74, 46)'
  ctx.fillRect(cx + cs * 0.23, y, cs * 0.22, cs * 0.035)
  for (let i = 0; i < 4; i++) {
    const x = cx + cs * (0.25 + i * 0.053)
    ctx.fillStyle = 'rgb(250, 244, 230)'
    ctx.fillRect(x, y - cs * 0.09, cs * 0.022, cs * 0.09)
    if (i < lit) flame(ctx, x + cs * 0.011, y - cs * 0.09, cs * 0.022, time, i)
  }
}

function snowman(ctx: Ctx, st: Stage): void {
  const { cx, cy, cs, tone } = st
  const x = cx + cs * 1.45
  const y = cy + cs * 0.15
  const white = css(tone([238, 244, 252]))
  circle(ctx, x, y - cs * 0.28, cs * 0.32, white)
  circle(ctx, x, y - cs * 0.72, cs * 0.22, white)
  circle(ctx, x, y - cs * 1.05, cs * 0.16, white)
  for (const [dx, dy] of [[-0.06, -1.09], [0.06, -1.09], [0, -0.78], [0, -0.66]]) {
    circle(ctx, x + dx * cs, y + dy * cs, cs * 0.025, css(tone([30, 30, 36])))
  }
  poly(ctx, css(tone([240, 130, 40])), [[x, y - cs * 1.06], [x + cs * 0.2, y - cs * 1.02], [x, y - cs]])
  ctx.fillStyle = css(tone([190, 46, 46]))
  ctx.fillRect(x - cs * 0.17, y - cs * 0.93, cs * 0.34, cs * 0.07)
}

// Figur med fötterna i (x, y). Används av luciatåget och tomten
function person(ctx: Ctx, x: number, y: number, s: number, robe: string, sash: string, skin: string): void {
  poly(ctx, robe, [[x - s * 0.28, y], [x - s * 0.13, y - s * 0.68], [x + s * 0.13, y - s * 0.68], [x + s * 0.28, y]])
  ctx.strokeStyle = 'rgba(30, 36, 60, 0.6)' // så att vita särkar syns mot snön
  ctx.lineWidth = 1.2
  ctx.closePath()
  ctx.stroke()
  ctx.fillStyle = sash
  ctx.fillRect(x - s * 0.18, y - s * 0.44, s * 0.36, s * 0.06)
  circle(ctx, x, y - s * 0.82, s * 0.15, skin)
}

// Lucia går först, sedan tärnor och en stjärngosse
function lucia(ctx: Ctx, st: Stage): void {
  const { w, cs, time, tone } = st
  const s = cs * 1.05
  const lead = ((0.3 + time * 0.008) % 0.75) + 0.3
  const white = css(tone([246, 246, 250]))
  const skin = css(tone([236, 190, 160]))
  for (let i = 0; i < 5; i++) {
    const at = lead - i * 0.032
    const x = at * w
    const y = st.ground(at) - Math.abs(Math.sin(time * 3 + i)) * s * 0.05 + 4
    glow(ctx, x, y - s * 0.7, s * 1.1, [255, 196, 100], 0.28)
    person(ctx, x, y, s, white, css(tone(i ? [224, 224, 230] : [196, 36, 40])), skin)
    if (i === 4) {
      // Stjärngosse med strut och stjärna
      poly(ctx, white, [[x - s * 0.13, y - s * 0.93], [x, y - s * 1.45], [x + s * 0.13, y - s * 0.93]])
      circle(ctx, x + s * 0.3, y - s * 0.85, s * 0.08, 'rgb(255, 220, 110)')
    } else if (i === 0) {
      ctx.fillStyle = css(tone([44, 110, 64]))
      ctx.fillRect(x - s * 0.17, y - s * 1, s * 0.34, s * 0.07)
      for (let c = 0; c < 4; c++) flame(ctx, x - s * 0.13 + c * s * 0.087, y - s * 1, s * 0.05, time, c)
    } else {
      flame(ctx, x + s * 0.17, y - s * 0.55, s * 0.05, time, i + 4)
    }
  }
}

function santa(ctx: Ctx, st: Stage): void {
  const { cx, cy, cs, tone } = st
  const x = cx + cs * 2.4
  const y = cy + cs * 0.15
  const red = css(tone([198, 40, 40]))
  circle(ctx, x - cs * 0.32, y - cs * 0.42, cs * 0.24, css(tone([142, 100, 60]))) // säcken
  person(ctx, x, y, cs, red, css(tone([34, 30, 30])), css(tone([236, 190, 160])))
  poly(ctx, css(tone([244, 244, 244])), [[x - cs * 0.13, y - cs * 0.82], [x + cs * 0.13, y - cs * 0.82], [x, y - cs * 0.52]])
  poly(ctx, red, [[x - cs * 0.17, y - cs * 0.91], [x + cs * 0.14, y - cs * 1.3], [x + cs * 0.17, y - cs * 0.91]])
  circle(ctx, x + cs * 0.14, y - cs * 1.3, cs * 0.05, css(tone([244, 244, 244])))
}

const EGGS: RGB[] = [[240, 110, 140], [250, 208, 80], [110, 180, 240], [150, 210, 110], [190, 140, 230]]

// Påskägg, påskris, kycklingar och en påskkärring på kvasten
function easter(ctx: Ctx, st: Stage): void {
  const { w, h, cx, cy, cs, time, tone } = st
  ;[0.14, 0.245, 0.4, 0.43, 0.515, 0.69, 0.82, 0.85].forEach((at, i) => {
    const color = EGGS[i % EGGS.length]
    const x = at * w
    const y = st.ground(at) + cs * 0.12
    ctx.fillStyle = css(tone(color))
    ctx.beginPath()
    ctx.ellipse(x, y, cs * 0.14, cs * 0.19, (i % 3) * 0.3 - 0.3, 0, TAU)
    ctx.fill()
    circle(ctx, x, y - cs * 0.04, cs * 0.035, css(tone([255, 255, 255])))
  })
  // Påskris i kruka bredvid stugan
  const rx = cx + cs * 1.4
  ctx.strokeStyle = css(tone([110, 82, 62]))
  ctx.lineWidth = Math.max(1, cs * 0.035)
  for (let i = 0; i < 7; i++) {
    const tx = rx + (i - 3) * cs * 0.22
    const ty = cy - cs * (1.25 - Math.abs(i - 3) * 0.1)
    ctx.beginPath()
    ctx.moveTo(rx, cy - cs * 0.2)
    ctx.quadraticCurveTo(rx, cy - cs * 0.7, tx, ty)
    ctx.stroke()
    circle(ctx, tx + Math.sin(time * 2 + i) * cs * 0.03, ty, cs * 0.09, css(tone(EGGS[i % EGGS.length])))
  }
  poly(ctx, css(tone([170, 92, 60])), [[rx - cs * 0.25, cy - cs * 0.28], [rx + cs * 0.25, cy - cs * 0.28], [rx + cs * 0.17, cy + cs * 0.1], [rx - cs * 0.17, cy + cs * 0.1]])
  for (const [i, at] of [0.455, 0.475, 0.49].entries()) {
    const x = at * w
    const y = st.ground(at) - Math.max(0, Math.sin(time * 4 + i * 2)) * cs * 0.15
    circle(ctx, x, y - cs * 0.13, cs * 0.14, css(tone([252, 214, 70])))
    circle(ctx, x + cs * 0.08, y - cs * 0.3, cs * 0.09, css(tone([252, 222, 90])))
    poly(ctx, css(tone([238, 130, 40])), [[x + cs * 0.15, y - cs * 0.32], [x + cs * 0.25, y - cs * 0.29], [x + cs * 0.15, y - cs * 0.26]])
  }
  const bx = (((time * 0.04 + 0.7) % 1.3) - 0.15) * w
  const by = h * 0.2 + Math.sin(time * 1.3) * h * 0.02
  const s = cs * 1.1
  const dark = 'rgb(30, 24, 40)'
  ctx.strokeStyle = 'rgb(132, 92, 52)'
  ctx.lineWidth = s * 0.07
  ctx.beginPath()
  ctx.moveTo(bx - s * 0.7, by)
  ctx.lineTo(bx + s * 0.7, by - s * 0.1)
  ctx.stroke()
  poly(ctx, 'rgb(190, 148, 70)', [[bx - s * 0.6, by], [bx - s * 1.2, by - s * 0.22], [bx - s * 1.2, by + s * 0.25]])
  poly(ctx, dark, [[bx - s * 0.35, by], [bx, by - s * 0.6], [bx + s * 0.3, by - s * 0.04]])
  circle(ctx, bx + s * 0.04, by - s * 0.68, s * 0.15, 'rgb(236, 190, 160)')
  poly(ctx, 'rgb(200, 52, 60)', [[bx - s * 0.18, by - s * 0.66], [bx + s * 0.02, by - s * 0.95], [bx + s * 0.22, by - s * 0.66]])
}

// Majbrasa med lågor och gnistor
function valborg(ctx: Ctx, st: Stage): void {
  const { w, cs, time, wind, tone } = st
  const x = 0.82 * w
  const y = st.ground(0.82) + cs * 0.1
  glow(ctx, x, y - cs, cs * 7, [255, 140, 50], 0.4)
  ctx.strokeStyle = css(tone([92, 60, 40]))
  ctx.lineWidth = cs * 0.13
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath()
    ctx.moveTo(x + i * cs * 0.3, y)
    ctx.lineTo(x - i * cs * 0.07, y - cs * 1.1)
    ctx.stroke()
  }
  const layers: [RGB, number][] = [[[232, 76, 30], 1], [[255, 150, 40], 0.7], [[255, 224, 100], 0.42]]
  for (const [color, k] of layers) {
    for (let i = -2; i <= 2; i++) {
      const fx = x + i * cs * 0.28 * k
      const tall = cs * (1.9 - Math.abs(i) * 0.4) * k * (1 + 0.22 * Math.sin(time * 8 + i * 2 + k * 9))
      ctx.fillStyle = css(color, 0.92)
      ctx.beginPath()
      ctx.moveTo(fx - cs * 0.3 * k, y - cs * 0.25)
      ctx.quadraticCurveTo(fx - cs * 0.2 * k, y - tall * 0.7, fx + wind * tall * 0.6, y - cs * 0.3 - tall)
      ctx.quadraticCurveTo(fx + cs * 0.35 * k, y - tall * 0.6, fx + cs * 0.3 * k, y - cs * 0.25)
      ctx.fill()
    }
  }
  for (let i = 0; i < 18; i++) {
    const k = (time * 0.45 + i * 0.137) % 1
    const sx = x + Math.sin(i * 7 + k * 6) * cs * (0.3 + k) + wind * k * cs * 5
    circle(ctx, sx, y - cs * (1 + k * 3.6), cs * 0.035, css([255, 196, 90], 1 - k))
  }
}

// Vajande svensk flagga, (x, y) är övre vänstra hörnet
function flag(ctx: Ctx, x: number, y: number, fw: number, st: Stage): void {
  const fh = fw * 0.625
  const amp = fh * (0.05 + st.wind * 0.12)
  const slices = 24
  for (let i = 0; i < slices; i++) {
    const k = i / slices
    const dy = Math.sin(k * 7 - st.time * (3 + st.wind * 5)) * amp * k
    const cross = k >= 5 / 16 && k < 7 / 16
    ctx.fillStyle = css(st.tone(cross ? [254, 204, 2] : [0, 106, 167]))
    ctx.fillRect(x + k * fw, y + dy, fw / slices + 0.6, fh)
    if (!cross) {
      ctx.fillStyle = css(st.tone([254, 204, 2]))
      ctx.fillRect(x + k * fw, y + dy + fh * 0.4, fw / slices + 0.6, fh * 0.2)
    }
  }
}

function nationalDay(ctx: Ctx, st: Stage): void {
  const { w, cs, tone } = st
  for (const [at, height, fw] of [[0.82, 4.2, 1.8], [0.445, 1.3, 0.6], [0.16, 1.3, 0.6]]) {
    const x = at * w
    const y = st.ground(at) + cs * 0.1
    ctx.fillStyle = css(tone([236, 236, 232]))
    ctx.fillRect(x - cs * 0.035, y - cs * height, cs * 0.07, cs * height)
    circle(ctx, x, y - cs * height, cs * 0.08, css(tone([236, 196, 70])))
    flag(ctx, x + cs * 0.04, y - cs * height + cs * 0.08, cs * fw, st)
  }
}

// Midsommarstång med kransar och dansande små grodor runt
function midsummer(ctx: Ctx, st: Stage): void {
  const { w, cs, time, tone } = st
  const at = 0.82
  const x = at * w
  const y = st.ground(at) + cs * 0.1
  const top = y - cs * 4
  const leaf = css(tone([62, 136, 62]))
  const dancers: RGB[] = [[232, 84, 96], [250, 250, 246], [80, 140, 220], [250, 200, 70], [150, 100, 200], [240, 140, 60]]
  const dance = (behind: boolean): void => {
    dancers.forEach((color, i) => {
      const a = time * 0.6 + (i / dancers.length) * TAU
      if (Math.sin(a) < 0 !== behind) return
      const dx = x + Math.cos(a) * cs * 2
      const dy = y + Math.sin(a) * cs * 0.25 - Math.abs(Math.sin(time * 5 + i)) * cs * 0.12
      person(ctx, dx, dy, cs * 0.85, css(tone(color)), css(tone([255, 255, 255])), css(tone([236, 190, 160])))
    })
  }
  dance(true)
  ctx.strokeStyle = leaf
  ctx.lineWidth = cs * 0.16
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x, top)
  ctx.moveTo(x - cs, top + cs * 0.8)
  ctx.lineTo(x + cs, top + cs * 0.8)
  ctx.stroke()
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.arc(x + side * cs * 0.8, top + cs * 1.3, cs * 0.36, 0, TAU)
    ctx.stroke()
  }
  for (let i = 0; i < 22; i++) {
    const fy = y - (i / 22) * cs * 4
    circle(ctx, x + (i % 2 ? 1 : -1) * cs * 0.07, fy, cs * 0.05, css(tone(dancers[i % dancers.length])))
  }
  flag(ctx, x, top - cs * 0.45, cs * 0.6, st)
  dance(false)
}

// Pumpor med lyktansikten, fladdermöss och ett litet spöke
function halloween(ctx: Ctx, st: Stage): void {
  const { w, h, cx, cs, time, tone } = st
  const pumpkins: [number, number][] = [
    [cx + cs * 0.95, 0.3],
    [cx - cs * 1.1, 0.24],
    [0.43 * w, 0.34],
    [0.455 * w, 0.22],
    [0.84 * w, 0.38],
  ]
  for (const [x, size] of pumpkins) {
    const r = cs * size
    const y = st.ground(x / w) + cs * 0.12 - r * 0.6
    glow(ctx, x, y, r * 3, [255, 140, 40], 0.3)
    for (const [dx, rx] of [[-0.55, 0.6], [0.55, 0.6], [0, 0.7]]) {
      ctx.fillStyle = css(tone(dx ? [214, 106, 28] : [236, 128, 36]))
      ctx.beginPath()
      ctx.ellipse(x + dx * r, y, r * rx, r * 0.8, 0, 0, TAU)
      ctx.fill()
    }
    ctx.fillStyle = css(tone([90, 110, 50]))
    ctx.fillRect(x - r * 0.1, y - r * 1.1, r * 0.2, r * 0.35)
    const face = css([255, 214, 90])
    for (const side of [-1, 1]) {
      poly(ctx, face, [[x + side * r * 0.5, y - r * 0.05], [x + side * r * 0.3, y - r * 0.4], [x + side * r * 0.12, y - r * 0.05]])
    }
    poly(ctx, face, [[x - r * 0.55, y + r * 0.2], [x - r * 0.2, y + r * 0.35], [x, y + r * 0.22], [x + r * 0.2, y + r * 0.35], [x + r * 0.55, y + r * 0.2], [x, y + r * 0.6]])
  }
  for (let i = 0; i < 6; i++) {
    const x = (((time * (0.03 + i * 0.006) + i * 0.19) % 1.2) - 0.1) * w
    const y = h * (0.14 + (i % 3) * 0.07) + Math.sin(time * 2.5 + i * 2) * h * 0.025
    const s = cs * 0.34
    const flap = Math.sin(time * 11 + i) * s * 0.5
    for (const side of [-1, 1]) {
      poly(ctx, 'rgb(20, 16, 30)', [[x, y - s * 0.2], [x + side * s, y - flap - s * 0.3], [x + side * s * 0.7, y - flap * 0.4 + s * 0.1], [x, y + s * 0.3]])
    }
    circle(ctx, x, y, s * 0.24, 'rgb(20, 16, 30)')
  }
  const gx = 0.69 * w
  const gy = st.ground(0.69) - cs * 1.6 + Math.sin(time * 1.4) * cs * 0.25
  ctx.fillStyle = css(mix([255, 255, 255], [190, 210, 240], 0.3), 0.75)
  ctx.beginPath()
  ctx.arc(gx, gy, cs * 0.3, Math.PI, TAU)
  ctx.lineTo(gx + cs * 0.3, gy + cs * 0.55)
  for (let i = 1; i <= 6; i++) ctx.lineTo(gx + cs * (0.3 - i * 0.1), gy + cs * (i % 2 ? 0.4 : 0.55))
  ctx.fill()
  for (const side of [-1, 1]) circle(ctx, gx + side * cs * 0.1, gy, cs * 0.045, 'rgb(20, 20, 40)')
}

export function drawHolidays(ctx: Ctx, st: Stage, calendar: Calendar): void {
  const { holidays } = calendar
  ctx.save()
  if (holidays.has('christmas')) christmas(ctx, st)
  if (holidays.has('advent')) advent(ctx, st, calendar.candles)
  if (holidays.has('christmas') && st.cover > 0.2) snowman(ctx, st)
  if (holidays.has('christmasEve')) santa(ctx, st)
  if (holidays.has('lucia')) lucia(ctx, st)
  if (holidays.has('easter')) easter(ctx, st)
  if (holidays.has('valborg')) valborg(ctx, st)
  if (holidays.has('nationalDay')) nationalDay(ctx, st)
  if (holidays.has('midsummer')) midsummer(ctx, st)
  if (holidays.has('halloween')) halloween(ctx, st)
  ctx.restore()
}
