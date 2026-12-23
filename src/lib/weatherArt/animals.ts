// Skogens djur som promenerar förbi: älg, björn, rådjur, räv och hare.
// Läget härleds ur tiden, så här finns inget eget tillstånd.

import { css, type RGB } from './color'
import { circle, poly, type Stage } from './holidays'

type Ctx = CanvasRenderingContext2D
type Kind = 'moose' | 'bear' | 'deer' | 'fox' | 'hare'

// speed = andel av skärmbredden per sekund, size i stugstorlekar
type Body = {
  speed: number
  size: number
  fur: RGB
  length: number // kroppens halva längd
  depth: number // kroppens halva höjd
  legs: number
  legWidth: number
  neck: [number, number] // huvudets läge från bogen
  head: number
}

const ANIMALS: Record<Kind, Body> = {
  moose: { speed: 0.022, size: 1.5, fur: [128, 92, 66], length: 0.62, depth: 0.34, legs: 0.75, legWidth: 0.12, neck: [0.34, -0.42], head: 0.22 },
  bear: { speed: 0.026, size: 1.35, fur: [134, 90, 58], length: 0.66, depth: 0.42, legs: 0.36, legWidth: 0.24, neck: [0.28, -0.08], head: 0.27 },
  deer: { speed: 0.038, size: 1.1, fur: [188, 128, 78], length: 0.5, depth: 0.25, legs: 0.62, legWidth: 0.08, neck: [0.24, -0.45], head: 0.17 },
  fox: { speed: 0.048, size: 0.85, fur: [226, 112, 44], length: 0.52, depth: 0.22, legs: 0.34, legWidth: 0.1, neck: [0.24, -0.22], head: 0.21 },
  hare: { speed: 0.065, size: 0.7, fur: [172, 146, 118], length: 0.36, depth: 0.26, legs: 0.24, legWidth: 0.13, neck: [0.14, -0.28], head: 0.21 },
}

const ORDER: Kind[] = ['moose', 'fox', 'bear', 'hare', 'deer']
const FROM = -0.08 // strax utanför skärmen
const SPAN = 1.16
const PAUSE = 90 // sekunder mellan två djur, så att det känns lite speciellt när ett dyker upp

const seconds = (kind: Kind): number => SPAN / ANIMALS[kind].speed + PAUSE
const ROUND = ORDER.reduce((sum, kind) => sum + seconds(kind), 0)

function drawAnimal(ctx: Ctx, st: Stage, kind: Kind, x: number, y: number, dir: number, time: number): void {
  const a = ANIMALS[kind]
  const s = st.cs * a.size
  // Haren får vit vinterpäls när snön ligger
  const base: RGB = kind === 'hare' && st.cover > 0.3 ? [236, 240, 246] : a.fur
  const fur = css(st.tone(base))
  const dark = css(st.tone([base[0] * 0.65, base[1] * 0.65, base[2] * 0.65]))
  const light = css(st.tone([244, 236, 222]))
  const black = css(st.tone([24, 18, 18]))
  const hop = kind === 'hare' ? Math.abs(Math.sin(time * 6)) * 0.3 : Math.abs(Math.sin(time * 5)) * 0.02

  const oval = (cx: number, cy: number, rx: number, ry: number, color: string, angle = 0): void => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(cx * s, cy * s, rx * s, ry * s, angle, 0, Math.PI * 2)
    ctx.fill()
  }
  const line = (color: string, width: number, x1: number, y1: number, x2: number, y2: number): void => {
    ctx.strokeStyle = color
    ctx.lineWidth = width * s
    ctx.beginPath()
    ctx.moveTo(x1 * s, y1 * s)
    ctx.lineTo(x2 * s, y2 * s)
    ctx.stroke()
  }

  ctx.save()
  ctx.translate(x, y - hop * s)
  ctx.scale(dir, 1) // alla djur ritas vända åt höger
  ctx.lineCap = 'round'
  const by = -(a.legs + a.depth * 0.7) // kroppens mitt

  // Ben i gångtakt, de bortre lite mörkare
  for (const [at, phase, color] of [[-0.75, 0, dark], [0.55, Math.PI, dark], [-0.55, Math.PI, fur], [0.75, 0, fur]] as const) {
    const swing = Math.sin(time * (kind === 'hare' ? 6 : 5) + phase) * a.legs * 0.28
    line(color, a.legWidth, at * a.length, by, at * a.length + swing, -a.legWidth / 2)
  }

  // Svans
  if (kind === 'fox') {
    oval(-a.length - 0.26, by + 0.02, 0.36, 0.15, fur, 0.25)
    oval(-a.length - 0.52, by - 0.05, 0.12, 0.09, light, 0.25)
  } else if (kind === 'hare' || kind === 'deer') {
    oval(-a.length, by - 0.05, 0.11, 0.11, light)
  }

  oval(0, by, a.length, a.depth, fur)
  if (kind === 'moose' || kind === 'bear') oval(a.length * 0.4, by - a.depth * 0.5, a.length * 0.5, a.depth * 0.75, fur) // puckel

  const hx = a.length * 0.8 + a.neck[0]
  const hy = by + a.neck[1]
  line(fur, a.head * 1.2, a.length * 0.7, by - a.depth * 0.2, hx, hy)

  // Öron
  if (kind === 'bear') {
    for (const ex of [-0.14, 0.08]) circle(ctx, (hx + ex) * s, (hy - a.head * 0.85) * s, 0.09 * s, fur)
  } else {
    const long = kind === 'hare' ? 0.42 : kind === 'fox' ? 0.24 : 0.2
    for (const ex of [-0.12, 0.02]) {
      poly(ctx, ex < 0 ? dark : fur, [[(hx + ex - 0.06) * s, (hy - a.head * 0.5) * s], [(hx + ex - 0.05) * s, (hy - a.head * 0.5 - long) * s], [(hx + ex + 0.08) * s, (hy - a.head * 0.6) * s]])
    }
  }

  // Huvud och nos
  oval(hx, hy, a.head, a.head * 0.85, fur)
  const long = kind === 'moose' ? 1.25 : kind === 'bear' || kind === 'hare' ? 0.8 : 1.05
  const nx = hx + a.head * long
  const ny = hy + a.head * (kind === 'moose' ? 0.55 : 0.25)
  if (kind === 'fox') poly(ctx, light, [[hx * s, hy * s], [nx * s, ny * s], [hx * s, (hy + a.head * 0.8) * s]])
  else oval((hx + nx) / 2, (hy + ny) / 2, a.head * 0.75, a.head * (kind === 'moose' ? 0.55 : 0.4), kind === 'bear' ? css(st.tone([186, 146, 104])) : fur, 0.3)
  circle(ctx, nx * s, ny * s, a.head * 0.2 * s, black)
  circle(ctx, (hx + a.head * 0.25) * s, (hy - a.head * 0.25) * s, 0.035 * s, black)

  // Horn
  const horn = css(st.tone([214, 188, 140]))
  if (kind === 'moose') {
    line(horn, 0.06, hx - 0.05, hy - 0.15, hx - 0.25, hy - 0.4)
    oval(hx - 0.36, hy - 0.46, 0.28, 0.12, horn, 0.35)
    for (const ex of [-0.58, -0.44, -0.3, -0.16]) line(horn, 0.045, hx + ex, hy - 0.48, hx + ex - 0.03, hy - 0.68)
  } else if (kind === 'deer') {
    line(horn, 0.045, hx - 0.02, hy - 0.14, hx - 0.1, hy - 0.52)
    line(horn, 0.04, hx - 0.06, hy - 0.34, hx + 0.08, hy - 0.46)
  }
  ctx.restore()
}

// Vilket djur som går just nu och hur långt det har kommit. Vartannat varv går de åt andra hållet
function walker(ctx: Ctx, st: Stage, at: number): void {
  const round = Math.floor(at / ROUND)
  let left = at - round * ROUND
  for (const [i, kind] of ORDER.entries()) {
    const total = seconds(kind)
    if (left < total) {
      const travelled = left * ANIMALS[kind].speed
      if (travelled > SPAN) return
      const dir = (i + round) % 2 ? -1 : 1
      const x = dir > 0 ? FROM + travelled : FROM + SPAN - travelled
      drawAnimal(ctx, st, kind, x * st.w, st.ground(x) + st.cs * 0.25, dir, left)
      return
    }
    left -= total
  }
}

// start är slumpad per flik, så att man möter olika djur
export function drawAnimals(ctx: Ctx, st: Stage, start: number): void {
  walker(ctx, st, start + st.time)
}
