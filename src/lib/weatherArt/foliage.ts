// Björkar och rönnar som följer årstiden. Formerna är fasta, färg och mängd styrs av kalendern.

import type { Foliage } from '../season'
import { clamp01, css, mix, type RGB } from './color'

type Ctx = CanvasRenderingContext2D
type Kind = 'birch' | 'rowan'
type Dot = { x: number; y: number; order: number; shade: number } // i trädets höjd som enhet, y uppåt negativt

export type LeafTree = { x: number; size: number; kind: Kind; phase: number; leaves: Dot[]; clusters: Dot[] }

export type TreeLight = { tone: (c: RGB) => RGB; snow: RGB; cover: number }

const TAU = Math.PI * 2
const PLACES: [number, number, Kind][] = [
  [0.355, 0.125, 'birch'],
  [0.565, 0.11, 'rowan'],
  [0.755, 0.14, 'birch'],
  [0.905, 0.115, 'rowan'],
  [0.075, 0.12, 'birch'],
  [0.285, 0.1, 'rowan'],
  [0.405, 0.09, 'birch'],
  [0.64, 0.12, 'birch'],
  [0.695, 0.09, 'rowan'],
  [0.97, 0.13, 'birch'],
]
// Grenarnas spetsar, från stammen
const BRANCHES: [number, number, number][] = [
  [0.35, -0.24, 0.55],
  [0.42, 0.25, 0.63],
  [0.52, -0.2, 0.76],
  [0.6, 0.19, 0.82],
  [0.7, -0.1, 0.94],
  [0.74, 0.07, 0.97],
]

// Fast slumpföljd, så att kronorna ser likadana ut varje gång
function seeded(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

export function makeLeafTrees(): LeafTree[] {
  return PLACES.map(([x, size, kind], i) => {
    const r = seeded(1009 + i * 7919)
    const around = (count: number, spread: number): Dot[] =>
      Array.from({ length: count }, (_, n) => {
        const [, tx, ty] = BRANCHES[n % BRANCHES.length]
        const angle = r() * TAU
        const d = Math.sqrt(r()) * spread
        return { x: tx * 0.9 + Math.cos(angle) * d, y: -ty + Math.sin(angle) * d * 0.8, order: r(), shade: Math.floor(r() * 3) }
      })
    return { x, size, kind, phase: r() * TAU, leaves: around(230, 0.14), clusters: around(18, 0.1) }
  })
}

export function drawLeafTree(
  ctx: Ctx,
  x: number,
  y: number,
  s: number,
  bend: number,
  tree: LeafTree,
  foliage: Foliage,
  light: TreeLight,
  time: number,
): void {
  const { tone, snow, cover } = light
  const sway = (h: number): number => bend * h * h * s
  const px = (dx: number, dy: number): number => x + dx * s + sway(-dy)
  const bark = tone(tree.kind === 'birch' ? [222, 222, 214] : [104, 82, 70])

  // Stam och grenar
  ctx.lineCap = 'round'
  ctx.strokeStyle = css(bark)
  ctx.lineWidth = s * 0.05
  ctx.beginPath()
  ctx.moveTo(x, y + s * 0.03)
  ctx.quadraticCurveTo(x + sway(0.2), y - s * 0.4, px(0, -0.82), y - s * 0.82)
  ctx.stroke()
  for (const [from, tx, ty] of BRANCHES) {
    ctx.lineWidth = s * 0.018
    ctx.beginPath()
    ctx.moveTo(px(0, -from), y - from * s)
    ctx.quadraticCurveTo(px(tx * 0.3, -ty + 0.06), y - (ty - 0.06) * s, px(tx, -ty), y - ty * s)
    ctx.stroke()
    if (cover > 0.02) {
      ctx.strokeStyle = css(snow, Math.min(cover, 0.95))
      ctx.lineWidth = s * 0.012
      ctx.beginPath()
      ctx.moveTo(px(tx * 0.35, -ty + 0.075), y - (ty - 0.06) * s)
      ctx.lineTo(px(tx, -ty - 0.012), y - (ty + 0.012) * s)
      ctx.stroke()
      ctx.strokeStyle = css(bark)
    }
  }
  if (tree.kind === 'birch') {
    ctx.fillStyle = css(tone([54, 50, 52]))
    for (let i = 0; i < 6; i++) {
      const k = 0.08 + i * 0.1
      ctx.fillRect(px(i % 2 ? -0.022 : 0.002, -k), y - k * s, s * 0.022, s * 0.01)
    }
  }

  // Löven ritas i tre nyanser, en bana per nyans
  const base: RGB = tree.kind === 'birch' ? foliage.birch : foliage.rowan
  const shades: RGB[] = [mix(base, [20, 40, 20], 0.22), base, mix(base, [255, 250, 200], 0.2)]
  const radius = s * 0.028 * (0.45 + 0.55 * foliage.leaves)
  shades.forEach((shade, n) => {
    ctx.fillStyle = css(tone(shade))
    ctx.beginPath()
    for (const d of tree.leaves) {
      if (d.shade !== n || d.order >= foliage.leaves) continue
      const lx = px(d.x, d.y) + Math.sin(time * 2.4 + d.order * 40) * s * 0.004
      ctx.moveTo(lx + radius, y + d.y * s)
      ctx.arc(lx, y + d.y * s, radius, 0, TAU)
    }
    ctx.fill()
  })

  // Rönnens blommor och bär
  if (tree.kind === 'rowan') {
    const cluster = (color: RGB, amount: number, size: number): void => {
      ctx.fillStyle = css(tone(color))
      ctx.beginPath()
      for (const d of tree.clusters) {
        if (d.order >= amount) continue
        for (const [ox, oy] of [[0, 0], [1.4, 0.3], [-1.3, 0.5], [0.2, 1.4], [0.4, -1.1]]) {
          const cx = px(d.x, d.y) + ox * s * size
          const cy = y + d.y * s + oy * s * size
          ctx.moveTo(cx + s * size, cy)
          ctx.arc(cx, cy, s * size, 0, TAU)
        }
      }
      ctx.fill()
    }
    cluster([250, 248, 232], foliage.blossom, 0.011)
    cluster(mix([130, 164, 60], [214, 40, 32], foliage.ripe), foliage.berries, 0.01)
  }

  // Löv som singlar ner på hösten
  const count = Math.round(clamp01(foliage.falling) * 9)
  ctx.fillStyle = css(tone(base))
  for (let i = 0; i < count; i++) {
    const d = tree.leaves[i * 11]
    const k = (time * (0.09 + d.order * 0.05) + i / 9 + d.order) % 1
    const fx = px(d.x, d.y) + Math.sin(k * 14 + i) * s * 0.06 + bend * k * s * 0.8
    const fy = y + d.y * s * (1 - k)
    ctx.beginPath()
    ctx.ellipse(fx, fy, s * 0.024, s * 0.012, k * 12 + i, 0, TAU)
    ctx.fill()
  }
}
