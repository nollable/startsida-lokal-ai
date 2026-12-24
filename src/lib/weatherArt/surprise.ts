// Ssch! Läs inte vidare om du vill bli överraskad.

import i18n from '../../i18n'
import { css, type RGB } from './color'
import { circle, flame, glow, poly, type Stage } from './holidays'

type Ctx = CanvasRenderingContext2D

const TAU = Math.PI * 2
const PARTY: RGB[] = [[240, 90, 120], [252, 204, 70], [90, 180, 240], [130, 214, 120], [180, 130, 236]]

function balloons(ctx: Ctx, st: Stage): void {
  const { w, h, cs, time, wind } = st
  for (let i = 0; i < 12; i++) {
    const k = (time * (0.022 + (i % 4) * 0.004) + i * 0.317) % 1
    const x = (((i * 0.233 + 0.05) % 1) + wind * k * 0.1) * w + Math.sin(time + i * 2) * cs * 0.4
    const y = h * (1.1 - k * 1.25)
    const r = cs * 0.45
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(x, y + r * 1.2)
    ctx.quadraticCurveTo(x + r * 0.6, y + r * 2.2, x, y + r * 3.2)
    ctx.stroke()
    ctx.fillStyle = css(PARTY[i % PARTY.length], 0.92)
    ctx.beginPath()
    ctx.ellipse(x, y, r, r * 1.2, 0, 0, TAU)
    ctx.fill()
    circle(ctx, x - r * 0.35, y - r * 0.45, r * 0.2, 'rgba(255, 255, 255, 0.55)')
  }
}

function confetti(ctx: Ctx, st: Stage): void {
  const { w, h, time } = st
  for (let i = 0; i < 90; i++) {
    const k = (time * (0.05 + (i % 7) * 0.008) + i * 0.6180339) % 1
    ctx.save()
    ctx.translate(((i * 0.7548776) % 1) * w + Math.sin(time * 1.5 + i) * 18, k * h)
    ctx.rotate(time * 2 + i)
    ctx.fillStyle = css(PARTY[i % PARTY.length], 0.85)
    ctx.fillRect(-4, -2, 8, 4 * Math.abs(Math.sin(time * 3 + i)) + 1)
    ctx.restore()
  }
}

// Luftballong med en hälsning på släp
function airship(ctx: Ctx, st: Stage): void {
  const { w, h, cs, time } = st
  const x = (((time * 0.012 + 0.55) % 1.5) - 0.25) * w
  const y = h * 0.17 + Math.sin(time * 0.7) * h * 0.012
  const r = cs * 1.3
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = css(PARTY[i])
    ctx.beginPath()
    ctx.ellipse(x, y, r * (1 - i * 0.19), r * 1.15, 0, 0, TAU)
    ctx.fill()
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (const side of [-1, 1]) {
    ctx.moveTo(x + side * r * 0.5, y + r)
    ctx.lineTo(x + side * r * 0.22, y + r * 1.7)
  }
  ctx.moveTo(x - r * 0.3, y + r * 1.9)
  ctx.lineTo(x - r * 1.4, y + r * 1.9)
  ctx.stroke()
  ctx.fillStyle = 'rgb(150, 100, 60)'
  ctx.fillRect(x - r * 0.25, y + r * 1.7, r * 0.5, r * 0.35)

  const text = i18n.t('surprise.birthday')
  ctx.font = `700 ${Math.round(cs * 0.55)}px system-ui, sans-serif`
  const tw = ctx.measureText(text).width + cs * 0.8
  const bx = x - r * 1.4 - tw
  const by = y + r * 1.9 - cs * 0.45
  ctx.fillStyle = 'rgb(255, 250, 236)'
  ctx.fillRect(bx, by, tw, cs * 0.9)
  ctx.fillStyle = 'rgb(190, 50, 90)'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, bx + tw / 2, by + cs * 0.46)
}

// Tårta med tända ljus, och en älg i partyhatt som kommer och gratulerar
function party(ctx: Ctx, st: Stage): void {
  const { w, cs, time, tone } = st
  const x = 0.44 * w
  const y = st.ground(0.44) + cs * 0.15
  glow(ctx, x, y - cs, cs * 3, [255, 200, 120], 0.3)
  for (const [width, bottom] of [[2, 0], [1.4, 0.55]]) {
    ctx.fillStyle = css(tone([240, 150, 170]))
    ctx.fillRect(x - (width * cs) / 2, y - (bottom + 0.55) * cs, width * cs, cs * 0.55)
    ctx.fillStyle = css(tone([255, 248, 238]))
    ctx.fillRect(x - (width * cs) / 2, y - (bottom + 0.55) * cs, width * cs, cs * 0.14)
  }
  for (let i = 0; i < 5; i++) {
    const lx = x + (i - 2) * cs * 0.26
    ctx.fillStyle = css(tone(PARTY[i]))
    ctx.fillRect(lx - cs * 0.035, y - cs * 1.42, cs * 0.07, cs * 0.32)
    flame(ctx, lx, y - cs * 1.42, cs * 0.08, time, i)
  }

  const mx = 0.5 * w + Math.sin(time * 0.25) * cs
  const my = st.ground(mx / w) + cs * 0.15
  const fur = css(tone([108, 76, 52]))
  ctx.strokeStyle = fur
  ctx.lineCap = 'round'
  ctx.lineWidth = cs * 0.16
  ctx.beginPath()
  for (const dx of [-0.55, -0.3, 0.3, 0.55]) {
    ctx.moveTo(mx + dx * cs, my - cs)
    ctx.lineTo(mx + dx * cs, my)
  }
  ctx.stroke()
  ctx.fillStyle = fur
  ctx.beginPath()
  ctx.ellipse(mx, my - cs * 1.15, cs * 0.8, cs * 0.45, 0, 0, TAU)
  ctx.fill()
  // Huvudet vänt mot tårtan
  const hx = mx - cs * 0.95
  const hy = my - cs * 1.75 + Math.sin(time * 2) * cs * 0.05
  ctx.lineWidth = cs * 0.34
  ctx.beginPath()
  ctx.moveTo(mx - cs * 0.55, my - cs * 1.3)
  ctx.lineTo(hx, hy)
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(hx - cs * 0.14, hy + cs * 0.05, cs * 0.36, cs * 0.22, -0.25, 0, TAU)
  ctx.fill()
  ctx.strokeStyle = css(tone([206, 176, 128]))
  ctx.lineWidth = cs * 0.09
  ctx.beginPath()
  for (const side of [-1, 1]) {
    ctx.moveTo(hx, hy - cs * 0.15)
    ctx.lineTo(hx + side * cs * 0.5, hy - cs * 0.45)
    ctx.lineTo(hx + side * cs * 0.55, hy - cs * 0.7)
    ctx.moveTo(hx + side * cs * 0.35, hy - cs * 0.36)
    ctx.lineTo(hx + side * cs * 0.3, hy - cs * 0.62)
  }
  ctx.stroke()
  circle(ctx, hx - cs * 0.12, hy - cs * 0.02, cs * 0.04, css(tone([20, 16, 16])))
  poly(ctx, css(tone(PARTY[2])), [[hx - cs * 0.17, hy - cs * 0.16], [hx, hy - cs * 0.75], [hx + cs * 0.17, hy - cs * 0.16]])
  circle(ctx, hx, hy - cs * 0.75, cs * 0.08, css(tone(PARTY[1])))
}

export function drawSurprise(ctx: Ctx, st: Stage): void {
  ctx.save()
  party(ctx, st)
  balloons(ctx, st)
  airship(ctx, st)
  confetti(ctx, st)
  ctx.restore()
}
